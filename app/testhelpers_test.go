package app

import (
	"context"
	"log/slog"
	"os"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/require"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"

	"github.com/sigpanic/goink/internal/activity"
	"github.com/sigpanic/goink/internal/agent"
	"github.com/sigpanic/goink/internal/approval"
	"github.com/sigpanic/goink/internal/chapter"
	"github.com/sigpanic/goink/internal/character"
	"github.com/sigpanic/goink/internal/config"
	"github.com/sigpanic/goink/internal/deletion"
	"github.com/sigpanic/goink/internal/llm"
	"github.com/sigpanic/goink/internal/llm/adapter"
	"github.com/sigpanic/goink/internal/location"
	"github.com/sigpanic/goink/internal/mcp_tools"
	"github.com/sigpanic/goink/internal/migrate"
	"github.com/sigpanic/goink/internal/novel"
	"github.com/sigpanic/goink/internal/preference"
	"github.com/sigpanic/goink/internal/reader"
	"github.com/sigpanic/goink/internal/report"
	"github.com/sigpanic/goink/internal/rollback"
	"github.com/sigpanic/goink/internal/session"
	"github.com/sigpanic/goink/internal/setting"
	"github.com/sigpanic/goink/internal/skill"
	"github.com/sigpanic/goink/internal/storage"
	"github.com/sigpanic/goink/internal/storyarc"
	"github.com/sigpanic/goink/internal/style"
	"github.com/sigpanic/goink/internal/testsupport"
	"github.com/sigpanic/goink/internal/timeline"
	"github.com/sigpanic/goink/internal/volume"
	"github.com/sigpanic/goink/internal/writing"
)

// setupTestApp creates a fully initialized App with a temp directory,
// in-memory SQLite, and all stores. Resources are cleaned up via t.Cleanup.
func setupTestApp(t *testing.T) *App {
	t.Helper()

	tmpDir := testsupport.Isolate(t)

	logger := slog.New(slog.NewTextHandler(os.Stderr, &slog.HandlerOptions{Level: slog.LevelDebug}))

	// Set global config so config.DataDirPath() etc. resolve to tmpDir.
	cfg := &config.AppConfig{DataDir: tmpDir}
	config.Set(cfg)

	// Ensure novel sub-directories exist.
	require.NoError(t, os.MkdirAll(filepath.Join(tmpDir, "novels"), 0o755))
	require.NoError(t, os.MkdirAll(filepath.Join(tmpDir, "skills"), 0o755))

	// In-memory SQLite (no CGO needed).
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	require.NoError(t, err, "open in-memory SQLite")

	t.Cleanup(func() {
		sqlDB, _ := db.DB()
		if sqlDB != nil {
			_ = sqlDB.Close()
		}
	})

	// Run auto-migration (pure GORM, no CGO).
	require.NoError(t, migrate.Run(db, logger), "run migrations")

	activityStore := activity.NewStore(db, logger)
	activityStore.InitTracking(context.Background())

	// Load settings (creates default row).
	settings, err := config.LoadSettings(db)
	require.NoError(t, err, "load settings")

	// Register operation log hooks.
	require.NoError(t, storage.RegisterOplogHooks(db))

	// Domain stores.
	novelStore := novel.NewStore(db, logger)
	preferenceStore := preference.NewStore(db, logger)
	settingStore := setting.NewStore(db, logger)
	chapterStore := chapter.NewStore(db, logger)
	characterStore := character.NewStore(db, logger)
	sessionStore := session.NewStore(db, logger)
	timelineStore := timeline.NewStore(db, logger)
	storyarcStore := storyarc.NewStore(db, logger)
	locationStore := location.NewStore(db, logger)
	readerStore := reader.NewStore(db, logger)
	turnCommitStore := rollback.NewStore(db, logger)
	writingStore := writing.NewStore(db, logger)
	styleStore := style.NewStore(db, logger)
	volumeStore := volume.NewStore(db, logger)

	skillStore, err := skill.NewStore(logger, filepath.Join(tmpDir, "skills"))
	require.NoError(t, err, "init skill store")

	// MCP tool registry.
	registry := mcp_tools.NewRegistry(logger)
	mcp_tools.RegisterAllTools(registry)

	// LLM client with empty providers (no real API calls in tests).
	llmClient, err := llm.NewClient(&llm.UserLLMConfig{Version: llm.ConfigVersion, Adapters: map[adapter.Protocol]llm.AdapterConfig{}}, logger)
	require.NoError(t, err, "create LLM client")

	// Approval service.
	approvals := approval.NewService(logger, settings.ApprovalMode)

	// Cancel manager.
	cancelMgr := agent.NewCancelManager()

	// Agent.
	ag := agent.New(llmClient, registry, sessionStore, chapterStore, db, approvals, logger, skillStore, cancelMgr)

	ctx, cancel := context.WithCancel(context.Background())
	t.Cleanup(cancel)

	app := &App{
		emitEvent: func(context.Context, string, ...any) {},
		ctx:       ctx,
		cancel:    cancel,
		logger:    logger,
		cfg:       cfg,
		settings:  settings,
		db:        db,
		llmClient: llmClient,
		agent:     ag,
		cancelMgr: cancelMgr,
		registry:  registry,
		approvals: approvals,

		novel:      novelStore,
		preference: preferenceStore,
		setting:    settingStore,
		chapter:    chapterStore,
		character:  characterStore,
		session:    sessionStore,
		skill:      skillStore,
		style:      styleStore,
		timeline:   timelineStore,
		storyarc:   storyarcStore,
		location:   locationStore,
		reader:     readerStore,
		turnCommit: turnCommitStore,
		writing:    writingStore,
		volume:     volumeStore,
		activity:   activityStore,
	}
	app.reportService = report.NewService(activityStore, writingStore)
	chapterDeletionGuard := deletion.NewGuard(
		deletion.For(deletion.EntityChapter, timelineStore.ChapterDeletionBlockers),
		deletion.For(deletion.EntityChapter, storyarcStore.ChapterDeletionBlockers),
		deletion.For(deletion.EntityChapter, readerStore.ChapterDeletionBlockers),
		deletion.For(deletion.EntityChapter, characterStore.ChapterDeletionBlockers),
	)
	app.chapterService = chapter.NewService(chapterStore, volumeStore, chapterDeletionGuard,
		[]chapter.ReferenceCleaner{timelineStore, storyarcStore, readerStore, characterStore}, logger, nil, nil)

	return app
}

// createTestNovel creates a novel in the database and returns it.
// It also ensures the novel's directory exists on disk.
func createTestNovel(t *testing.T, app *App) *novel.Novel {
	t.Helper()

	n := &novel.Novel{
		Title:       "Test Novel",
		Genre:       "fantasy",
		Description: "A novel for testing",
	}
	require.NoError(t, app.db.Create(n).Error, "create test novel")

	// Ensure the novel's directory exists (normally done by the git init flow).
	novelDir := config.NovelDirPath(n.ID)
	require.NoError(t, os.MkdirAll(novelDir, 0o755), "create novel dir")

	return n
}

func int64Ptr(v int64) *int64 {
	return &v
}

func createTestChapter(t *testing.T, app *App, novelID int64) *chapter.Chapter {
	t.Helper()
	ch, err := app.CreateChapter(CreateChapterInput{NovelID: novelID, Title: "Test Chapter"})
	require.NoError(t, err, "create test chapter")
	return ch
}
