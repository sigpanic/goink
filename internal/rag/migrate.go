package rag

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"

	"github.com/sigpanic/goink/internal/platform"
)

const vectorTablePrefix = "vec_novel_"

var requiredVectorColumns = []string{
	"embedding",
	"chunk_id",
	"content",
	"chunk_type",
	"chapter_id",
	"chunk_index",
	"start_position",
}

// MigrateLegacyVectors 把主库里的旧 vec_novel_N 直拷到独立向量库。
//
// 只处理 schema 兼容的表；缺 start_position 或仍含 chapter_number 的旧表直接
// 丢弃，交给 RebuildAll 重建。迁移是幂等的：旧表和新表同时存在时比较行数，
// 新表不少于旧表就删旧表，否则删新表重拷。
func MigrateLegacyVectors(ctx context.Context, mainSQL *sql.DB, vectorPath string, log *slog.Logger) error {
	conn, err := mainSQL.Conn(ctx)
	if err != nil {
		return fmt.Errorf("rag: 获取主库连接: %w", err)
	}
	defer conn.Close()

	novelIDs, err := legacyVectorNovelIDs(ctx, conn)
	if err != nil {
		return err
	}
	if len(novelIDs) == 0 {
		log.Info("rag: 没有需要迁移的旧向量表")
		return nil
	}

	if err := os.MkdirAll(filepath.Dir(vectorPath), 0o755); err != nil {
		return fmt.Errorf("rag: 创建向量库目录: %w", err)
	}
	if err := checkMigrationSpace(ctx, conn, novelIDs, vectorPath, log); err != nil {
		return err
	}
	if _, err := conn.ExecContext(ctx, fmt.Sprintf(
		"ATTACH DATABASE '%s' AS vec", escapeSQLString(vectorPath),
	)); err != nil {
		return fmt.Errorf("rag: attach 向量库: %w", err)
	}
	defer func() {
		if _, detachErr := conn.ExecContext(context.Background(), "DETACH DATABASE vec"); detachErr != nil {
			log.Warn("rag: detach 向量库失败", "err", detachErr)
		}
	}()

	var errs []error
	for _, novelID := range novelIDs {
		if err := migrateOneVectorTable(ctx, conn, novelID, log); err != nil {
			errs = append(errs, fmt.Errorf("novel %d: %w", novelID, err))
		}
	}
	if len(errs) > 0 {
		return errors.Join(errs...)
	}
	return nil
}

// legacyVectorNovelIDs 返回主库中纯 vec_novel_<id> 表的 id，排除 shadow 表。
func legacyVectorNovelIDs(ctx context.Context, conn *sql.Conn) ([]int64, error) {
	rows, err := conn.QueryContext(ctx,
		"SELECT name FROM main.sqlite_master WHERE type = 'table' AND name LIKE 'vec_novel_%'",
	)
	if err != nil {
		return nil, fmt.Errorf("rag: 扫描旧向量表: %w", err)
	}
	defer rows.Close()

	var ids []int64
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, fmt.Errorf("rag: 读取旧向量表名: %w", err)
		}
		suffix := strings.TrimPrefix(name, vectorTablePrefix)
		id, err := strconv.ParseInt(suffix, 10, 64)
		if err != nil {
			continue
		}
		ids = append(ids, id)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("rag: 遍历旧向量表: %w", err)
	}
	sort.Slice(ids, func(i, j int) bool { return ids[i] < ids[j] })
	return ids, nil
}

func checkMigrationSpace(ctx context.Context, conn *sql.Conn, novelIDs []int64, vectorPath string, log *slog.Logger) error {
	estimate := estimateLegacyVectorBytes(ctx, conn, novelIDs, log)
	if estimate == 0 {
		return nil
	}
	free, err := platform.FreeDiskBytes(filepath.Dir(vectorPath))
	if err != nil {
		return fmt.Errorf("rag: 检查向量库磁盘空间: %w", err)
	}
	need := estimate * 12 / 10
	if free < need {
		return fmt.Errorf(
			"rag: 向量库磁盘空间不足，需要约 %d MB，当前可用 %d MB",
			need/1024/1024, free/1024/1024,
		)
	}
	return nil
}

// estimateLegacyVectorBytes 用块数 × 2KB + 正文字节估算旧向量占用。
func estimateLegacyVectorBytes(ctx context.Context, conn *sql.Conn, novelIDs []int64, log *slog.Logger) int64 {
	var total int64
	for _, novelID := range novelIDs {
		table := fmt.Sprintf("%s%d", vectorTablePrefix, novelID)
		var count, textBytes int64
		err := conn.QueryRowContext(ctx, fmt.Sprintf(
			"SELECT COUNT(*), COALESCE(SUM(LENGTH(CAST(content AS BLOB))), 0) FROM main.%s",
			quoteIdentifier(table),
		)).Scan(&count, &textBytes)
		if err != nil {
			log.Warn("rag: 估算旧向量大小失败，跳过预检", "table", table, "err", err)
			continue
		}
		total += count*2048 + textBytes
	}
	return total
}

func migrateOneVectorTable(ctx context.Context, conn *sql.Conn, novelID int64, log *slog.Logger) error {
	table := fmt.Sprintf("%s%d", vectorTablePrefix, novelID)

	oldExists, err := tableExistsInSchema(ctx, conn, "main", table)
	if err != nil {
		return err
	}
	if !oldExists {
		return nil
	}

	oldCols, err := tableColumns(ctx, conn, "main", table)
	if err != nil {
		return err
	}
	if !vectorColumnsCompatible(oldCols) {
		log.Warn("rag: 旧向量表 schema 不兼容，丢弃并等待重建", "table", table)
		if _, err := conn.ExecContext(ctx, "DROP TABLE main."+quoteIdentifier(table)); err != nil {
			return fmt.Errorf("丢弃不兼容旧表 %s: %w", table, err)
		}
		return nil
	}

	newExists, err := tableExistsInSchema(ctx, conn, "vec", table)
	if err != nil {
		return err
	}
	if newExists {
		newCols, err := tableColumns(ctx, conn, "vec", table)
		if err != nil {
			return err
		}
		if !vectorColumnsCompatible(newCols) {
			if _, err := conn.ExecContext(ctx, "DROP TABLE vec."+quoteIdentifier(table)); err != nil {
				return fmt.Errorf("丢弃不兼容新表 %s: %w", table, err)
			}
			newExists = false
		}
	}

	if newExists {
		oldCount, newCount, err := vectorTableCounts(ctx, conn, table)
		if err != nil {
			return err
		}
		if newCount >= oldCount {
			if _, err := conn.ExecContext(ctx, "DROP TABLE main."+quoteIdentifier(table)); err != nil {
				return fmt.Errorf("删除已完成的旧表 %s: %w", table, err)
			}
			log.Info("rag: 向量表已迁移，删除旧表", "table", table, "chunks", newCount)
			return nil
		}
		if _, err := conn.ExecContext(ctx, "DROP TABLE vec."+quoteIdentifier(table)); err != nil {
			return fmt.Errorf("删除不完整的新表 %s: %w", table, err)
		}
	}

	if err := createVectorTable(ctx, conn, "vec", table); err != nil {
		return err
	}
	if _, err := conn.ExecContext(ctx, fmt.Sprintf(
		`INSERT INTO vec.%s (embedding, chunk_id, content, chunk_type, chapter_id, chunk_index, start_position)
		 SELECT embedding, chunk_id, content, chunk_type, chapter_id, chunk_index, start_position FROM main.%s`,
		quoteIdentifier(table), quoteIdentifier(table),
	)); err != nil {
		return fmt.Errorf("拷贝向量表 %s: %w", table, err)
	}

	oldCount, newCount, err := vectorTableCounts(ctx, conn, table)
	if err != nil {
		return err
	}
	if oldCount != newCount {
		_, _ = conn.ExecContext(ctx, "DROP TABLE vec."+quoteIdentifier(table))
		return fmt.Errorf("向量表 %s 行数不一致: old=%d new=%d", table, oldCount, newCount)
	}
	if _, err := conn.ExecContext(ctx, "DROP TABLE main."+quoteIdentifier(table)); err != nil {
		return fmt.Errorf("删除旧向量表 %s: %w", table, err)
	}
	log.Info("rag: 向量表迁移完成", "table", table, "chunks", newCount)
	return nil
}

func createVectorTable(ctx context.Context, conn *sql.Conn, schema, table string) error {
	_, err := conn.ExecContext(ctx, fmt.Sprintf(`CREATE VIRTUAL TABLE %s.%s USING vec0(
		embedding float[512] distance_metric=cosine,
		chunk_id text,
		content text,
		chunk_type text,
		chapter_id integer,
		chunk_index integer,
		start_position integer
	)`, schema, quoteIdentifier(table)))
	if err != nil {
		return fmt.Errorf("创建向量表 %s: %w", table, err)
	}
	return nil
}

func vectorTableCounts(ctx context.Context, conn *sql.Conn, table string) (oldCount, newCount int64, err error) {
	if err := conn.QueryRowContext(ctx, "SELECT COUNT(*) FROM main."+quoteIdentifier(table)).Scan(&oldCount); err != nil {
		return 0, 0, fmt.Errorf("统计旧表 %s: %w", table, err)
	}
	if err := conn.QueryRowContext(ctx, "SELECT COUNT(*) FROM vec."+quoteIdentifier(table)).Scan(&newCount); err != nil {
		return 0, 0, fmt.Errorf("统计新表 %s: %w", table, err)
	}
	return oldCount, newCount, nil
}

func tableExistsInSchema(ctx context.Context, conn *sql.Conn, schema, table string) (bool, error) {
	var n int
	query := fmt.Sprintf("SELECT COUNT(*) FROM %s.sqlite_master WHERE type = 'table' AND name = ?", schema)
	if err := conn.QueryRowContext(ctx, query, table).Scan(&n); err != nil {
		return false, fmt.Errorf("检查 %s.%s: %w", schema, table, err)
	}
	return n > 0, nil
}

func tableColumns(ctx context.Context, conn *sql.Conn, schema, table string) ([]string, error) {
	rows, err := conn.QueryContext(ctx, fmt.Sprintf(
		"SELECT * FROM %s.%s LIMIT 0", schema, quoteIdentifier(table),
	))
	if err != nil {
		return nil, fmt.Errorf("读取 %s.%s 列: %w", schema, table, err)
	}
	defer rows.Close()
	cols, err := rows.Columns()
	if err != nil {
		return nil, fmt.Errorf("读取 %s.%s 列名: %w", schema, table, err)
	}
	return cols, nil
}

func vectorColumnsCompatible(cols []string) bool {
	have := make(map[string]bool, len(cols))
	for _, col := range cols {
		have[strings.ToLower(col)] = true
	}
	if have["chapter_number"] {
		return false
	}
	for _, col := range requiredVectorColumns {
		if !have[col] {
			return false
		}
	}
	return true
}

func quoteIdentifier(name string) string {
	return `"` + strings.ReplaceAll(name, `"`, `""`) + `"`
}

func escapeSQLString(s string) string {
	return strings.ReplaceAll(s, "'", "''")
}
