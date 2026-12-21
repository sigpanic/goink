package storage

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
)

// VacuumResult 描述一次 VACUUM 的结果。
type VacuumResult struct {
	FreelistBefore int64 // 执行前的空闲页数
	FreelistAfter  int64 // 执行后的空闲页数；跳过时为 0
	Skipped        bool  // 没有空闲页，未执行 VACUUM
}

// Vacuum 对 SQLite 数据库执行一次空间回收：checkpoint WAL，读取 freelist，
// 有空间才执行 VACUUM。主库和独立向量库都可以复用。
func Vacuum(ctx context.Context, db *sql.DB) (VacuumResult, error) {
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

	if _, err := db.ExecContext(ctx, "VACUUM"); err != nil {
		return VacuumResult{FreelistBefore: before}, fmt.Errorf("storage: VACUUM 失败: %w", err)
	}

	var after int64
	if err := db.QueryRowContext(ctx, "PRAGMA freelist_count").Scan(&after); err != nil {
		return VacuumResult{FreelistBefore: before}, fmt.Errorf("storage: 读取 VACUUM 后 freelist 失败: %w", err)
	}
	return VacuumResult{FreelistBefore: before, FreelistAfter: after}, nil
}
