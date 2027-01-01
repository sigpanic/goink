package storage

import (
	"context"
	"log/slog"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/require"
)

func TestVacuum(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "main.db")
	db, err := Open(dbPath, slog.Default())
	require.NoError(t, err)
	t.Cleanup(func() { _ = Close(db) })
	sqlDB, err := db.DB()
	require.NoError(t, err)

	require.NoError(t, db.Exec("CREATE TABLE junk (id INTEGER PRIMARY KEY, payload TEXT)").Error)
	require.NoError(t, db.Exec(`WITH RECURSIVE cnt(x) AS (
		SELECT 1 UNION ALL SELECT x + 1 FROM cnt WHERE x < 1000
	)
	INSERT INTO junk (payload) SELECT hex(randomblob(256)) FROM cnt`).Error)
	require.NoError(t, db.Exec("DELETE FROM junk").Error)

	result, err := Vacuum(context.Background(), sqlDB, dbPath)
	require.NoError(t, err)
	require.False(t, result.Skipped)
	require.Greater(t, result.FreelistBefore, int64(0))
	require.Zero(t, result.FreelistAfter)

	// 第二次没有空闲页，应跳过。
	result, err = Vacuum(context.Background(), sqlDB, dbPath)
	require.NoError(t, err)
	require.True(t, result.Skipped)
}

func TestVacuumNilDB(t *testing.T) {
	_, err := Vacuum(context.Background(), nil, "")
	require.Error(t, err)
}
