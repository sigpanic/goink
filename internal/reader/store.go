package reader

import (
	"context"
	"fmt"
	"log/slog"

	"gorm.io/gorm"

	"github.com/sigpanic/goink/internal/deletion"
	"github.com/sigpanic/goink/internal/storage"
)

// Store 管理 ReaderPerspective 持久化。DB 导出供调用方做简单 CRUD。
type Store struct {
	DB     *gorm.DB
	logger *slog.Logger
}

// NewStore 创建 reader 存储。
func NewStore(db *gorm.DB, logger *slog.Logger) *Store {
	return &Store{DB: db, logger: logger}
}

// ListByNovelOptions 是 ListByNovel 的可选参数。
type ListByNovelOptions struct {
	PageParams storage.PageParams
	Search     string // 空字符串=不过滤，按 content LIKE OR related_truth LIKE 模糊匹配
	Type       string // 空字符串=不过滤，"known"/"suspense"/"misconception"
	Order      string // 空字符串=默认 type, planted_chapter_id ASC
}

// ListByNovel 分页列出某小说的读者认知条目，支持搜索和按类型过滤。
// 前端全量拉取（Size=-1）和全局搜索复用。
func (s *Store) ListByNovel(ctx context.Context, novelID int64, opts ListByNovelOptions) (*storage.PageResult[ReaderPerspective], error) {
	pp := opts.PageParams
	pp.Normalize()

	q := s.DB.WithContext(ctx).Model(&ReaderPerspective{}).Where("novel_id = ?", novelID)

	if opts.Search != "" {
		q = q.Where("content LIKE ? OR related_truth LIKE ?", "%"+opts.Search+"%", "%"+opts.Search+"%")
	}
	if opts.Type != "" {
		q = q.Where("type = ?", opts.Type)
	}

	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, fmt.Errorf("reader store: count: %w", err)
	}

	order := opts.Order
	if order == "" {
		order = "type, planted_chapter_id ASC"
	}
	var items []ReaderPerspective
	if err := q.Order(order).Offset(pp.Offset()).Limit(pp.Size).Find(&items).Error; err != nil {
		return nil, fmt.Errorf("reader store: list: %w", err)
	}

	s.logger.Debug("reader store: listed", "novel_id", novelID, "total", total, "page", pp.Page)
	return storage.NewPageResult(items, total, pp.Page, pp.Size), nil
}

// ListActive 返回全部未回收（revealed_chapter=0）的读者认知条目。
// 全量返回——活跃集合天然小，context builder 和 MCP 工具需要完整快照。
func (s *Store) ListActive(ctx context.Context, novelID int64) ([]ReaderPerspective, error) {
	var items []ReaderPerspective
	if err := s.DB.WithContext(ctx).
		Where("novel_id = ? AND revealed_chapter_id IS NULL", novelID).
		Order("type, planted_chapter_id ASC").
		Find(&items).Error; err != nil {
		return nil, fmt.Errorf("reader store: list active: %w", err)
	}
	return items, nil
}

// ClearChapterReferences 解除指定章节在读者认知条目中的引用，保留条目本身。
// planted_chapter_id 与 revealed_chapter_id 均置空；置空 revealed 后条目回到未回收状态。
func (s *Store) ClearChapterReferences(ctx context.Context, tx *gorm.DB, novelID, chapterID int64) error {
	db := s.DB
	if tx != nil {
		db = tx
	}
	db = db.WithContext(ctx)

	if err := db.Model(&ReaderPerspective{}).
		Where("novel_id = ? AND planted_chapter_id = ?", novelID, chapterID).
		Update("planted_chapter_id", nil).Error; err != nil {
		return fmt.Errorf("reader store: clear planted chapter reference: %w", err)
	}
	if err := db.Model(&ReaderPerspective{}).
		Where("novel_id = ? AND revealed_chapter_id = ?", novelID, chapterID).
		Update("revealed_chapter_id", nil).Error; err != nil {
		return fmt.Errorf("reader store: clear revealed chapter reference: %w", err)
	}
	return nil
}

// ChapterDeletionBlockers 返回引用指定章节的读者认知条目。
func (s *Store) ChapterDeletionBlockers(ctx context.Context, novelID, chapterID int64) ([]deletion.Blocker, error) {
	var items []ReaderPerspective
	if err := s.DB.WithContext(ctx).
		Where("novel_id = ? AND (planted_chapter_id = ? OR revealed_chapter_id = ?)", novelID, chapterID, chapterID).
		Order("id ASC").
		Find(&items).Error; err != nil {
		return nil, fmt.Errorf("reader store: query chapter deletion blockers: %w", err)
	}

	var blockers []deletion.Blocker
	for _, item := range items {
		if item.PlantedChapterID != nil && *item.PlantedChapterID == chapterID {
			blockers = append(blockers, deletion.Blocker{Kind: "reader_planted", ID: item.ID, Label: item.Content})
		}
		if item.RevealedChapterID != nil && *item.RevealedChapterID == chapterID {
			blockers = append(blockers, deletion.Blocker{Kind: "reader_revealed", ID: item.ID, Label: item.Content})
		}
	}
	return blockers, nil
}
