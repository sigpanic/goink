package storage

import (
	"context"
	"log/slog"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/require"
)

func TestOpenVectorDB(t *testing.T) {
	path := filepath.Join(t.TempDir(), "nested", "novel-vectors.db")
	db, err := OpenVectorDB(path, slog.Default())
	require.NoError(t, err)
	t.Cleanup(func() { _ = CloseVectorDB(db) })

	require.NoError(t, db.Ping())

	var mode string
	require.NoError(t, db.QueryRow("PRAGMA journal_mode").Scan(&mode))
	require.Equal(t, "wal", mode)

	// 验证 sqlite-vec 扩展已注册，且向量库文件可正常建 vec0 表。
	_, err = db.ExecContext(
		context.Background(),
		`CREATE VIRTUAL TABLE vec_test USING vec0(embedding float[8], chunk_id text)`,
	)
	require.NoError(t, err)
}

func TestCloseVectorDBNil(t *testing.T) {
	require.NoError(t, CloseVectorDB(nil))
}

func TestOpenVectorDBAfterMainDB(t *testing.T) {
	dir := t.TempDir()
	mainDB, err := Open(filepath.Join(dir, "main.db"), slog.Default())
	require.NoError(t, err)
	t.Cleanup(func() { _ = Close(mainDB) })

	// 主库已注册过 sqlite-vec；再次打开向量库不应受全局注册状态影响。
	vectorDB, err := OpenVectorDB(filepath.Join(dir, "vectors", "novel-vectors.db"), slog.Default())
	require.NoError(t, err)
	t.Cleanup(func() { _ = CloseVectorDB(vectorDB) })

	_, err = vectorDB.Exec(`CREATE VIRTUAL TABLE vec_test USING vec0(embedding float[8], chunk_id text)`)
	require.NoError(t, err)
}
