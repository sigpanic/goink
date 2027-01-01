package storage

import (
	"context"
	"database/sql"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"sort"

	"gorm.io/gorm"

	"github.com/sigpanic/goink/internal/config"
	"github.com/sigpanic/goink/internal/platform"
)

// StorageStats 是设置页“存储”接口返回的完整快照。
type StorageStats struct {
	DataDir           string            `json:"dataDir"`
	DataDirBytes      int64             `json:"dataDirBytes"`
	DataDirFreeBytes  int64             `json:"dataDirFreeBytes"`
	MainDBBytes       int64             `json:"mainDBBytes"`
	MainDBPageBytes   int64             `json:"mainDBPageBytes"`
	MainDBFreeBytes   int64             `json:"mainDBFreeBytes"`
	MessagesBytes     int64             `json:"messagesBytes"`
	OperationLogBytes int64             `json:"operationLogBytes"`
	OtherMainDBBytes  int64             `json:"otherMainDBBytes"`
	VectorDB          VectorDBStats     `json:"vectorDB"`
	LocalDataDir      string            `json:"localDataDir"`
	LocalDataBytes    int64             `json:"localDataBytes"`
	ConfigDir         string            `json:"configDir"`
	ConfigDirBytes    int64             `json:"configDirBytes"`
	TempDirFreeBytes  int64             `json:"tempDirFreeBytes"`
	Categories        []StorageCategory `json:"categories"`
	Novels            []NovelStorage    `json:"novels"`
}

// StorageCategory 是 DataDir 下一类数据的占用。
type StorageCategory struct {
	Key   string `json:"key"`
	Bytes int64  `json:"bytes"`
}

// VectorDBStats 是独立向量库的占用。
type VectorDBStats struct {
	Path           string `json:"path"`
	FileBytes      int64  `json:"fileBytes"`
	Chunks         int64  `json:"chunks"`
	EstimatedBytes int64  `json:"estimatedBytes"`
}

// NovelStorage 是单本小说的存储细分。
type NovelStorage struct {
	ID           int64  `json:"id"`
	Title        string `json:"title"`
	TotalBytes   int64  `json:"totalBytes"`
	ContentBytes int64  `json:"contentBytes"`
	GitBytes     int64  `json:"gitBytes"`
	AssetBytes   int64  `json:"assetBytes"`
	OtherBytes   int64  `json:"otherBytes"`
	VectorChunks int64  `json:"vectorChunks"`
	VectorBytes  int64  `json:"vectorBytes"`
}

// CollectStorageStats 统计 DataDir、主库、向量库、本机数据目录和每本小说的占用。
// 文件大小精确；主库分类和向量每本占用是估算，UI 需标注“约”。
func CollectStorageStats(ctx context.Context, db *gorm.DB, vectorDB *sql.DB) (*StorageStats, error) {
	dataDir := config.DataDirPath()
	stats := &StorageStats{
		DataDir:      dataDir,
		DataDirBytes: pathSize(dataDir),
		MainDBBytes:  sumFileSizes(config.GlobalDBPath(), "-wal", "-shm"),
		VectorDB: VectorDBStats{
			Path:      config.VectorDBPath(),
			FileBytes: sumFileSizes(config.VectorDBPath(), "-wal", "-shm"),
		},
		ConfigDir: filepath.Dir(config.LLMConfigPath()),
	}

	localRoot := localDataRoot(config.VectorDBPath())
	if localRoot != "" {
		stats.LocalDataDir = localRoot
		stats.LocalDataBytes = pathSize(localRoot)
	}
	stats.ConfigDirBytes = pathSize(stats.ConfigDir)
	stats.DataDirFreeBytes, _ = platform.FreeDiskBytes(dataDir)
	stats.TempDirFreeBytes, _ = platform.FreeDiskBytes(os.TempDir())

	pageSize := querySum(ctx, db, "PRAGMA page_size")
	pageCount := querySum(ctx, db, "PRAGMA page_count")
	freelist := querySum(ctx, db, "PRAGMA freelist_count")
	stats.MainDBPageBytes = pageSize * pageCount
	stats.MainDBFreeBytes = pageSize * freelist

	stats.MessagesBytes = querySum(ctx, db, `SELECT COALESCE(SUM(
		LENGTH(CAST(content AS BLOB)) +
		LENGTH(CAST(thinking_content AS BLOB)) +
		LENGTH(CAST(extra_metadata AS BLOB))
	), 0) FROM messages`)
	stats.OperationLogBytes = querySum(ctx, db, `SELECT COALESCE(SUM(
		LENGTH(CAST(old_values AS BLOB)) +
		LENGTH(CAST(new_values AS BLOB))
	), 0) FROM operation_log`)
	stats.OtherMainDBBytes = stats.MainDBBytes - stats.MessagesBytes - stats.OperationLogBytes
	if stats.OtherMainDBBytes < 0 {
		stats.OtherMainDBBytes = 0
	}

	novels, err := collectNovelStorage(ctx, db, vectorDB, &stats.VectorDB)
	if err != nil {
		return nil, err
	}
	stats.Novels = novels

	novelsBytes := pathSize(filepath.Join(dataDir, "novels"))
	attachmentsBytes := pathSize(filepath.Join(dataDir, "attachments"))
	backupsBytes := pathSize(filepath.Join(dataDir, "backups"))
	modelsBytes := pathSize(filepath.Join(dataDir, "models"))
	runtimeBytes := pathSize(filepath.Join(dataDir, "runtime"))
	userBytes := pathSize(filepath.Join(dataDir, "user"))
	logsBytes := logFilesSize(dataDir)

	stats.Categories = []StorageCategory{
		{Key: "main_db", Bytes: stats.MainDBBytes},
		{Key: "novels", Bytes: novelsBytes},
		{Key: "attachments", Bytes: attachmentsBytes},
		{Key: "backups", Bytes: backupsBytes},
		{Key: "models", Bytes: modelsBytes},
		{Key: "runtime", Bytes: runtimeBytes},
		{Key: "logs", Bytes: logsBytes},
		{Key: "user", Bytes: userBytes},
	}
	known := stats.MainDBBytes + novelsBytes + attachmentsBytes + backupsBytes +
		modelsBytes + runtimeBytes + logsBytes + userBytes
	other := stats.DataDirBytes - known
	if other < 0 {
		other = 0
	}
	stats.Categories = append(stats.Categories, StorageCategory{Key: "other", Bytes: other})

	sort.Slice(stats.Novels, func(i, j int) bool {
		return stats.Novels[i].TotalBytes > stats.Novels[j].TotalBytes
	})
	return stats, nil
}

func collectNovelStorage(ctx context.Context, db *gorm.DB, vectorDB *sql.DB, vectorStats *VectorDBStats) ([]NovelStorage, error) {
	var rows []struct {
		ID    int64
		Title string
	}
	if err := db.WithContext(ctx).Table("novels").Select("id, title").Order("id").Scan(&rows).Error; err != nil {
		return nil, fmt.Errorf("storage: 读取小说列表: %w", err)
	}

	novels := make([]NovelStorage, 0, len(rows))
	for _, row := range rows {
		item := NovelStorage{ID: row.ID, Title: row.Title}
		dir := config.NovelDirPath(row.ID)
		entries, err := os.ReadDir(dir)
		if err == nil {
			for _, entry := range entries {
				size := pathSize(filepath.Join(dir, entry.Name()))
				item.TotalBytes += size
				switch novelCategory(entry.Name(), entry.IsDir()) {
				case "content":
					item.ContentBytes += size
				case "git":
					item.GitBytes += size
				case "assets":
					item.AssetBytes += size
				default:
					item.OtherBytes += size
				}
			}
		}

		if vectorDB != nil {
			chunks, textBytes, err := vectorTableStats(ctx, vectorDB, row.ID)
			if err != nil {
				return nil, err
			}
			item.VectorChunks = chunks
			item.VectorBytes = chunks*2048 + textBytes
			vectorStats.Chunks += chunks
			vectorStats.EstimatedBytes += item.VectorBytes
		}
		novels = append(novels, item)
	}
	return novels, nil
}

func novelCategory(name string, isDir bool) string {
	if isDir {
		switch name {
		case "chapters", "outlines", "volumes", "plans":
			return "content"
		case ".git":
			return "git"
		case "skills", "style_samples":
			return "assets"
		default:
			return "other"
		}
	}
	if name == "goink.md" {
		return "content"
	}
	return "other"
}

func vectorTableStats(ctx context.Context, db *sql.DB, novelID int64) (chunks, textBytes int64, err error) {
	table := fmt.Sprintf("vec_novel_%d", novelID)
	var exists int
	if err := db.QueryRowContext(ctx,
		"SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = ?", table,
	).Scan(&exists); err != nil {
		return 0, 0, fmt.Errorf("storage: 检查向量表 %s: %w", table, err)
	}
	if exists == 0 {
		return 0, 0, nil
	}
	if err := db.QueryRowContext(ctx, fmt.Sprintf("SELECT COUNT(*) FROM %q", table)).Scan(&chunks); err != nil {
		return 0, 0, fmt.Errorf("storage: 统计向量表 %s: %w", table, err)
	}

	shadow := table + "_metadatatext01"
	if err := db.QueryRowContext(ctx,
		"SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = ?", shadow,
	).Scan(&exists); err != nil {
		return 0, 0, fmt.Errorf("storage: 检查向量元数据表 %s: %w", shadow, err)
	}
	if exists > 0 {
		if err := db.QueryRowContext(ctx,
			fmt.Sprintf("SELECT COALESCE(SUM(LENGTH(CAST(data AS BLOB))), 0) FROM %q", shadow),
		).Scan(&textBytes); err != nil {
			return 0, 0, fmt.Errorf("storage: 统计向量元数据 %s: %w", shadow, err)
		}
	}
	return chunks, textBytes, nil
}

func localDataRoot(vectorDBPath string) string {
	root := filepath.Dir(filepath.Dir(filepath.Dir(vectorDBPath)))
	if filepath.Base(root) == "goink-local" {
		return root
	}
	return ""
}

func pathSize(path string) int64 {
	info, err := os.Stat(path)
	if err != nil {
		return 0
	}
	if !info.IsDir() {
		return info.Size()
	}

	var total int64
	_ = filepath.WalkDir(path, func(_ string, entry fs.DirEntry, err error) error {
		if err != nil || entry.IsDir() {
			return nil
		}
		if info, err := entry.Info(); err == nil {
			total += info.Size()
		}
		return nil
	})
	return total
}

func sumFileSizes(path string, suffixes ...string) int64 {
	var total int64
	if info, err := os.Stat(path); err == nil && !info.IsDir() {
		total += info.Size()
	}
	for _, suffix := range suffixes {
		if info, err := os.Stat(path + suffix); err == nil && !info.IsDir() {
			total += info.Size()
		}
	}
	return total
}

func logFilesSize(dataDir string) int64 {
	matches, err := filepath.Glob(filepath.Join(dataDir, "goink.log*"))
	if err != nil {
		return 0
	}
	var total int64
	for _, path := range matches {
		if info, err := os.Stat(path); err == nil && !info.IsDir() {
			total += info.Size()
		}
	}
	return total
}

func querySum(ctx context.Context, db *gorm.DB, query string) int64 {
	var total int64
	if err := db.WithContext(ctx).Raw(query).Scan(&total).Error; err != nil {
		return 0
	}
	return total
}
