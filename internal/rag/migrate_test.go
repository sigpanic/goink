package rag

import (
	"context"
	"database/sql"
	"fmt"
	"log/slog"
	"path/filepath"
	"testing"

	sqlite_vec "github.com/asg017/sqlite-vec-go-bindings/cgo"
	"github.com/stretchr/testify/require"
)

func TestMigrateLegacyVectorsCopiesAndDropsOldTable(t *testing.T) {
	mainDB := openRawTestDB(t, filepath.Join(t.TempDir(), "novel-agent.db"))
	vectorPath := filepath.Join(t.TempDir(), "goink-local", "hash", "vectors", "novel-vectors.db")

	createTestVectorTable(t, mainDB, "vec_novel_1", false)
	insertTestVector(t, mainDB, "vec_novel_1", "chunk-1", "第一段")
	insertTestVector(t, mainDB, "vec_novel_1", "chunk-2", "第二段")

	require.NoError(t, MigrateLegacyVectors(context.Background(), mainDB, vectorPath, slog.Default()))
	require.False(t, testTableExists(t, mainDB, "main", "vec_novel_1"))

	// 幂等：旧表已删，再跑一次不应报错或改变结果。
	require.NoError(t, MigrateLegacyVectors(context.Background(), mainDB, vectorPath, slog.Default()))

	vecDB := openRawTestDB(t, vectorPath)
	require.Equal(t, int64(2), testCountRows(t, vecDB, "vec_novel_1"))
	var content string
	require.NoError(t, vecDB.QueryRow("SELECT content FROM vec_novel_1 WHERE chunk_id = 'chunk-1'").Scan(&content))
	require.Equal(t, "第一段", content)
}

func TestMigrateLegacyVectorsDropsIncompatibleSchema(t *testing.T) {
	mainDB := openRawTestDB(t, filepath.Join(t.TempDir(), "novel-agent.db"))
	vectorPath := filepath.Join(t.TempDir(), "novel-vectors.db")

	createTestVectorTable(t, mainDB, "vec_novel_2", true)
	require.NoError(t, MigrateLegacyVectors(context.Background(), mainDB, vectorPath, slog.Default()))
	require.False(t, testTableExists(t, mainDB, "main", "vec_novel_2"))

	vecDB := openRawTestDB(t, vectorPath)
	require.False(t, testTableExists(t, vecDB, "main", "vec_novel_2"))
}

func TestMigrateLegacyVectorsRecopiesWhenNewTableIsIncomplete(t *testing.T) {
	mainDB := openRawTestDB(t, filepath.Join(t.TempDir(), "novel-agent.db"))
	vectorPath := filepath.Join(t.TempDir(), "novel-vectors.db")

	// 新表已有 1 行，旧表有 2 行：应删除不完整的新表并重拷。
	vecDB := openRawTestDB(t, vectorPath)
	createTestVectorTable(t, vecDB, "vec_novel_3", false)
	insertTestVector(t, vecDB, "vec_novel_3", "chunk-old", "旧")
	createTestVectorTable(t, mainDB, "vec_novel_3", false)
	insertTestVector(t, mainDB, "vec_novel_3", "chunk-1", "一")
	insertTestVector(t, mainDB, "vec_novel_3", "chunk-2", "二")

	require.NoError(t, MigrateLegacyVectors(context.Background(), mainDB, vectorPath, slog.Default()))
	require.False(t, testTableExists(t, mainDB, "main", "vec_novel_3"))
	require.Equal(t, int64(2), testCountRows(t, vecDB, "vec_novel_3"))
}

func openRawTestDB(t *testing.T, path string) *sql.DB {
	t.Helper()
	sqlite_vec.Auto()
	db, err := sql.Open("sqlite3", path)
	require.NoError(t, err)
	db.SetMaxOpenConns(1)
	t.Cleanup(func() { _ = db.Close() })
	return db
}

func createTestVectorTable(t *testing.T, db *sql.DB, table string, legacy bool) {
	t.Helper()
	chapterColumns := "chapter_id integer, chunk_index integer, start_position integer"
	if legacy {
		chapterColumns = "chapter_number integer, chunk_index integer"
	}
	_, err := db.Exec(fmt.Sprintf(`CREATE VIRTUAL TABLE %s USING vec0(
		embedding float[512] distance_metric=cosine,
		chunk_id text,
		content text,
		chunk_type text,
		%s
	)`, table, chapterColumns))
	require.NoError(t, err)
}

func insertTestVector(t *testing.T, db *sql.DB, table, chunkID, content string) {
	t.Helper()
	emb, err := sqlite_vec.SerializeFloat32(make([]float32, 512))
	require.NoError(t, err)
	_, err = db.Exec(fmt.Sprintf(
		`INSERT INTO %s (embedding, chunk_id, content, chunk_type, chapter_id, chunk_index, start_position)
		 VALUES (?, ?, ?, 'paragraph', 1, 0, 0)`, table,
	), emb, chunkID, content)
	require.NoError(t, err)
}

func testCountRows(t *testing.T, db *sql.DB, table string) int64 {
	t.Helper()
	var n int64
	require.NoError(t, db.QueryRow("SELECT COUNT(*) FROM "+table).Scan(&n))
	return n
}

func testTableExists(t *testing.T, db *sql.DB, schema, table string) bool {
	t.Helper()
	var n int
	require.NoError(t, db.QueryRow(
		fmt.Sprintf("SELECT COUNT(*) FROM %s.sqlite_master WHERE type = 'table' AND name = ?", schema),
		table,
	).Scan(&n))
	return n > 0
}
