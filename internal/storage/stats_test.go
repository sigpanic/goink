package storage

import (
	"context"
	"database/sql"
	"os"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/require"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"

	"github.com/sigpanic/goink/internal/config"
	"github.com/sigpanic/goink/internal/platform"
)

func TestCollectStorageStats(t *testing.T) {
	dataDir := t.TempDir()
	home := t.TempDir()
	xdg := t.TempDir()
	localAppData := t.TempDir()
	t.Setenv("GOINK_DATA_DIR", dataDir)
	t.Setenv("HOME", home)
	t.Setenv("USERPROFILE", home)
	t.Setenv("XDG_DATA_HOME", xdg)
	t.Setenv("LOCALAPPDATA", localAppData)
	platform.ResetDataDirCache()
	t.Cleanup(platform.ResetDataDirCache)

	db, err := gorm.Open(sqlite.Open(config.GlobalDBPath()), &gorm.Config{})
	require.NoError(t, err)
	sqlDB, err := db.DB()
	require.NoError(t, err)
	t.Cleanup(func() { _ = sqlDB.Close() })
	require.NoError(t, db.Exec("CREATE TABLE novels (id INTEGER PRIMARY KEY, title TEXT)").Error)
	require.NoError(t, db.Exec("INSERT INTO novels (id, title) VALUES (1, '测试小说')").Error)
	require.NoError(t, db.Exec(`CREATE TABLE messages (
		id INTEGER PRIMARY KEY, content TEXT, thinking_content TEXT, extra_metadata TEXT
	)`).Error)
	require.NoError(t, db.Exec("INSERT INTO messages (content, thinking_content, extra_metadata) VALUES ('12345', '', '')").Error)
	require.NoError(t, db.Exec(`CREATE TABLE operation_log (
		id INTEGER PRIMARY KEY, old_values TEXT, new_values TEXT
	)`).Error)
	require.NoError(t, db.Exec("INSERT INTO operation_log (old_values, new_values) VALUES ('123', '456')").Error)

	writeFile := func(rel, content string) {
		t.Helper()
		path := filepath.Join(dataDir, rel)
		require.NoError(t, os.MkdirAll(filepath.Dir(path), 0o755))
		require.NoError(t, os.WriteFile(path, []byte(content), 0o644))
	}
	writeFile("novels/1/chapters/ch1.md", "0123456789")
	writeFile("novels/1/.git/obj", "12345")
	writeFile("novels/1/skills/a", "123")
	writeFile("novels/1/goink.md", "12")
	writeFile("novels/1/cover.png", "1")
	writeFile("attachments/a", "1234")
	writeFile("backups/b", "123456")
	writeFile("models/m", "1234567")
	writeFile("runtime/r", "12345678")
	writeFile("user/u", "123456789")
	writeFile("goink.log", "12345678901")
	writeFile("other.txt", "123456789012")

	vectorPath := config.VectorDBPath()
	require.NoError(t, os.MkdirAll(filepath.Dir(vectorPath), 0o755))
	vectorDB, err := sql.Open("sqlite3", vectorPath)
	require.NoError(t, err)
	t.Cleanup(func() { _ = vectorDB.Close() })
	require.NoError(t, vectorDB.Ping())
	require.NoError(t, execSQL(vectorDB, "CREATE TABLE vec_novel_1 (id INTEGER PRIMARY KEY)"))
	require.NoError(t, execSQL(vectorDB, "INSERT INTO vec_novel_1 (id) VALUES (1), (2)"))

	configDir := filepath.Dir(config.LLMConfigPath())
	require.NoError(t, os.MkdirAll(configDir, 0o755))
	require.NoError(t, os.WriteFile(filepath.Join(configDir, "config.json"), []byte("x"), 0o644))

	stats, err := CollectStorageStats(context.Background(), db, vectorDB)
	require.NoError(t, err)
	require.Equal(t, dataDir, stats.DataDir)
	require.Greater(t, stats.MainDBBytes, int64(0))
	require.Greater(t, stats.MainDBPageBytes, int64(0))
	require.GreaterOrEqual(t, stats.MainDBFreeBytes, int64(0))
	require.Greater(t, stats.DataDirFreeBytes, int64(0))
	require.Greater(t, stats.TempDirFreeBytes, int64(0))
	require.Equal(t, int64(5), stats.MessagesBytes)
	require.Equal(t, int64(6), stats.OperationLogBytes)
	require.GreaterOrEqual(t, stats.OtherMainDBBytes, int64(0))
	require.Equal(t, vectorPath, stats.VectorDB.Path)
	require.Greater(t, stats.VectorDB.FileBytes, int64(0))
	require.Equal(t, int64(2), stats.VectorDB.Chunks)
	require.Equal(t, int64(4096), stats.VectorDB.EstimatedBytes)
	require.Equal(t, "goink-local", filepath.Base(stats.LocalDataDir))
	require.Greater(t, stats.LocalDataBytes, int64(0))
	require.Equal(t, configDir, stats.ConfigDir)
	require.Greater(t, stats.ConfigDirBytes, int64(0))

	require.Len(t, stats.Novels, 1)
	novel := stats.Novels[0]
	require.Equal(t, int64(1), novel.ID)
	require.Equal(t, "测试小说", novel.Title)
	require.Equal(t, int64(21), novel.TotalBytes)
	require.Equal(t, int64(12), novel.ContentBytes)
	require.Equal(t, int64(5), novel.GitBytes)
	require.Equal(t, int64(3), novel.AssetBytes)
	require.Equal(t, int64(1), novel.OtherBytes)
	require.Equal(t, int64(2), novel.VectorChunks)
	require.Equal(t, int64(4096), novel.VectorBytes)

	require.Equal(t, int64(4), categoryBytes(stats.Categories, "attachments"))
	require.Equal(t, int64(6), categoryBytes(stats.Categories, "backups"))
	require.Equal(t, int64(7), categoryBytes(stats.Categories, "models"))
	require.Equal(t, int64(8), categoryBytes(stats.Categories, "runtime"))
	require.Equal(t, int64(9), categoryBytes(stats.Categories, "user"))
	require.Equal(t, int64(11), categoryBytes(stats.Categories, "logs"))
	require.Equal(t, int64(21), categoryBytes(stats.Categories, "novels"))
}

func execSQL(db *sql.DB, query string) error {
	_, err := db.ExecContext(context.Background(), query)
	return err
}

func categoryBytes(categories []StorageCategory, key string) int64 {
	for _, c := range categories {
		if c.Key == key {
			return c.Bytes
		}
	}
	return 0
}
