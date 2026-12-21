package storage

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"

	"github.com/sigpanic/goink/internal/platform"
)

// VacuumResult 描述一次 VACUUM 的结果。
type VacuumResult struct {
	FreelistBefore int64 // 执行前的空闲页数
	FreelistAfter  int64 // 执行后的空闲页数；跳过时为 0
	Skipped        bool  // 没有空闲页，未执行 VACUUM
}

// Vacuum 对 SQLite 数据库执行一次空间回收：checkpoint WAL，读取 freelist，
// 有空间才执行 VACUUM。主库和独立向量库都可以复用。
//
// dbPath 用于估算 VACUUM 临时库需要的空间；DataDir 和 os.TempDir() 可能在不同
// 分区（Windows 便携版常见），所以两边都要检查。
func Vacuum(ctx context.Context, db *sql.DB, dbPath string) (VacuumResult, error) {
	if db == nil {
		return VacuumResult{}, errors.New("storage: Vacuum 收到 nil 数据库")
	}

	// TRUNCATE 会把 WAL 内容并回主库，否则刚释放的页可能还没反映到 freelist。
	var busy, logPages, checkpointed int
	err := db.QueryRowContext(ctx, "PRAGMA wal_checkpoint(TRUNCATE)").Scan(&busy, &logPages, &checkpointed)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return VacuumResult{}, fmt.Errorf("storage: WAL checkpoint 失败: %w", err)
	}
	if busy != 0 {
		return VacuumResult{}, fmt.Errorf("storage: WAL checkpoint 未完成，数据库仍被占用")
	}

	var before int64
	if err := db.QueryRowContext(ctx, "PRAGMA freelist_count").Scan(&before); err != nil {
		return VacuumResult{}, fmt.Errorf("storage: 读取 freelist 失败: %w", err)
	}
	if before == 0 {
		return VacuumResult{Skipped: true}, nil
	}

	if err := checkVacuumSpace(dbPath); err != nil {
		return VacuumResult{FreelistBefore: before}, err
	}

	if _, err := db.ExecContext(ctx, "VACUUM"); err != nil {
		return VacuumResult{FreelistBefore: before}, fmt.Errorf("storage: VACUUM 失败: %w", err)
	}

	var after int64
	if err := db.QueryRowContext(ctx, "PRAGMA freelist_count").Scan(&after); err != nil {
		return VacuumResult{FreelistBefore: before}, fmt.Errorf("storage: 读取 VACUUM 后 freelist 失败: %w", err)
	}
	return VacuumResult{FreelistBefore: before, FreelistAfter: after}, nil
}

func checkVacuumSpace(dbPath string) error {
	info, err := os.Stat(dbPath)
	if err != nil {
		return fmt.Errorf("storage: 读取数据库大小: %w", err)
	}
	size := info.Size()

	dataDir := filepath.Dir(dbPath)
	tempDir := os.TempDir()
	dataFree, err := platform.FreeDiskBytes(dataDir)
	if err != nil {
		return err
	}
	tempFree, err := platform.FreeDiskBytes(tempDir)
	if err != nil {
		return err
	}
	same, err := platform.SameVolume(dataDir, tempDir)
	if err != nil {
		return err
	}

	need := size * 12 / 10
	if same {
		need = size * 22 / 10
	}
	if dataFree < need || tempFree < need {
		return fmt.Errorf(
			"storage: 磁盘空间不足，VACUUM 约需 %d MB；DataDir 可用 %d MB，临时目录可用 %d MB",
			need/1024/1024, dataFree/1024/1024, tempFree/1024/1024,
		)
	}
	return nil
}
