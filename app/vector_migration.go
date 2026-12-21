package app

import (
	"context"
	"fmt"
	"log/slog"

	"gorm.io/gorm"

	"github.com/sigpanic/goink/internal/config"
	"github.com/sigpanic/goink/internal/migrate/engine"
	"github.com/sigpanic/goink/internal/rag"
	"github.com/sigpanic/goink/internal/storage"
)

const vectorSplitMigrationName = "vector-db-split"

// registerVectorSplitMigration 把向量分库注册进现有 migrate.Run。
// 注册必须幂等：RetryStartup 会再次执行 initWithConfig。
func registerVectorSplitMigration(ctx context.Context) {
	for _, m := range engine.Registry {
		if m.Name == vectorSplitMigrationName {
			return
		}
	}
	engine.Registry = append(engine.Registry, engine.Migration{
		Name:           vectorSplitMigrationName,
		Description:    "把旧库中的向量索引拆分到独立向量库",
		RequiresBackup: false,
		NonFatal:       true,
		PostDBMigrationSteps: []engine.Step{
			&vectorCopyStep{ctx: ctx, vectorPath: config.VectorDBPath()},
			&vectorVacuumStep{ctx: ctx},
		},
	})
}

type vectorCopyStep struct {
	ctx        context.Context
	vectorPath string
}

func (s *vectorCopyStep) Key() string { return "1-copy-legacy-vectors" }

func (s *vectorCopyStep) Run(db *gorm.DB, log *slog.Logger) error {
	mainSQL, err := db.DB()
	if err != nil {
		return fmt.Errorf("获取主库连接: %w", err)
	}
	return rag.MigrateLegacyVectors(s.ctx, mainSQL, s.vectorPath, log)
}

type vectorVacuumStep struct {
	ctx context.Context
}

func (s *vectorVacuumStep) Key() string { return "2-vacuum-main" }

func (s *vectorVacuumStep) Run(db *gorm.DB, log *slog.Logger) error {
	mainSQL, err := db.DB()
	if err != nil {
		return fmt.Errorf("获取主库连接: %w", err)
	}
	result, err := storage.Vacuum(s.ctx, mainSQL, config.GlobalDBPath())
	if err != nil {
		return err
	}
	if result.Skipped {
		log.Info("主库没有空闲页，跳过 VACUUM")
		return nil
	}
	log.Info("主库压缩完成", "freelist_before", result.FreelistBefore, "freelist_after", result.FreelistAfter)
	return nil
}
