package character

import (
	"context"
	"fmt"
	"log/slog"

	"gorm.io/gorm"

	"github.com/sigpanic/goink/internal/deletion"
	"github.com/sigpanic/goink/internal/storage"
)

// Store 管理 Character 和 CharacterRelation 持久化。DB 导出供调用方做简单 CRUD。
type Store struct {
	DB     *gorm.DB
	logger *slog.Logger
}

// NewStore 创建 character 存储。
func NewStore(db *gorm.DB, logger *slog.Logger) *Store {
	return &Store{DB: db, logger: logger}
}

// ── Character ────────────────────────────────────────

// ListByNovelOptions 是 ListByNovel 的可选参数。
type ListByNovelOptions struct {
	PageParams storage.PageParams
	GroupID    *int64 // nil=全部，0=未分组，正整数=指定分组
	Search     string // 空字符串=不过滤，按 name LIKE 模糊匹配
	Order      string // 空字符串=默认 "updated_at DESC"；否则直接作为 ORDER BY 子句（如 "name ASC"）
}

// ListByNovel 分页列出某小说的角色，支持 name 搜索。
func (s *Store) ListByNovel(ctx context.Context, novelID int64, opts ListByNovelOptions) (*storage.PageResult[Character], error) {
	pp := opts.PageParams
	pp.Normalize()

	q := s.DB.WithContext(ctx).Model(&Character{}).Where("novel_id = ?", novelID)
	if opts.GroupID != nil {
		if *opts.GroupID < 0 {
			return nil, fmt.Errorf("分组 ID 不能为负数")
		}
		members := s.DB.WithContext(ctx).Model(&GroupMember{}).
			Select("character_id").Where("novel_id = ?", novelID)
		if *opts.GroupID == 0 {
			q = q.Where("id NOT IN (?)", members)
		} else {
			q = q.Where("id IN (?)", members.Where("group_id = ?", *opts.GroupID))
		}
	}

	if opts.Search != "" {
		q = q.Where("name LIKE ?", "%"+opts.Search+"%")
	}

	order := opts.Order
	if order == "" {
		order = "updated_at DESC"
	}

	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, fmt.Errorf("character store: count: %w", err)
	}

	var chars []Character
	if err := q.Order(order).Offset(pp.Offset()).Limit(pp.Size).Find(&chars).Error; err != nil {
		return nil, fmt.Errorf("character store: list: %w", err)
	}

	s.logger.Debug("character store: listed", "novel_id", novelID, "total", total, "page", pp.Page)
	return storage.NewPageResult(chars, total, pp.Page, pp.Size), nil
}

// GetByIDs 批量按 ID 取角色，用于关系查询时解析角色名。
func (s *Store) GetByIDs(ctx context.Context, ids []int64) ([]Character, error) {
	if len(ids) == 0 {
		return nil, nil
	}
	var chars []Character
	if err := s.DB.WithContext(ctx).Where("id IN ?", ids).Find(&chars).Error; err != nil {
		return nil, fmt.Errorf("character store: get by ids: %w", err)
	}
	return chars, nil
}

// ── CharacterRelation ─────────────────────────────────

// ListCurrentByNovel 返回某小说全部当前有效关系（is_current=true）。
// 前端关系图渲染用，数据量大时不建议直接给 LLM。
func (s *Store) ListCurrentByNovel(ctx context.Context, novelID int64) ([]CharacterRelation, error) {
	var rels []CharacterRelation
	if err := s.DB.WithContext(ctx).
		Where("novel_id = ? AND is_current = ?", novelID, true).
		Find(&rels).Error; err != nil {
		return nil, fmt.Errorf("character store: list current relations: %w", err)
	}
	return rels, nil
}

// ListByCharacter 返回某角色所有当前关系（is_current=true），不限方向。
func (s *Store) ListByCharacter(ctx context.Context, characterID int64) ([]CharacterRelation, error) {
	var rels []CharacterRelation
	if err := s.DB.WithContext(ctx).
		Where("(source_character_id = ? OR target_character_id = ?) AND is_current = ?", characterID, characterID, true).
		Find(&rels).Error; err != nil {
		return nil, fmt.Errorf("character store: list by character: %w", err)
	}
	return rels, nil
}

// ListByCharacters 批量按角色 ID 取当前关系，用于 LLM 按需查询指定角色群的关系网。
func (s *Store) ListByCharacters(ctx context.Context, characterIDs []int64) ([]CharacterRelation, error) {
	if len(characterIDs) == 0 {
		return nil, nil
	}
	var rels []CharacterRelation
	if err := s.DB.WithContext(ctx).
		Where("is_current = ? AND (source_character_id IN ? OR target_character_id IN ?)", true, characterIDs, characterIDs).
		Find(&rels).Error; err != nil {
		return nil, fmt.Errorf("character store: list by characters: %w", err)
	}
	return rels, nil
}

// GetHistory 返回两角色间全部关系记录（含历史），按时间升序。
// 不考虑方向——A→B 或 B→A 都算。
func (s *Store) GetHistory(ctx context.Context, charA, charB int64) ([]CharacterRelation, error) {
	var rels []CharacterRelation
	if err := s.DB.WithContext(ctx).
		Where("(source_character_id = ? AND target_character_id = ?) OR (source_character_id = ? AND target_character_id = ?)",
			charA, charB, charB, charA).
		Order("created_at ASC").
		Find(&rels).Error; err != nil {
		return nil, fmt.Errorf("character store: get history: %w", err)
	}
	return rels, nil
}

// ListBetweenCharacters 返回给定角色集合内部的当前关系边（两端都在集合内）。
func (s *Store) ListBetweenCharacters(ctx context.Context, characterIDs []int64) ([]CharacterRelation, error) {
	if len(characterIDs) == 0 {
		return nil, nil
	}
	var rels []CharacterRelation
	if err := s.DB.WithContext(ctx).
		Where("is_current = ? AND source_character_id IN ? AND target_character_id IN ?", true, characterIDs, characterIDs).
		Find(&rels).Error; err != nil {
		return nil, fmt.Errorf("character store: list between characters: %w", err)
	}
	return rels, nil
}

// Deactivate 将一条关系标记为非当前（is_current=false）。
func (s *Store) Deactivate(ctx context.Context, relationID int64) error {
	res := s.DB.WithContext(ctx).
		Model(&CharacterRelation{}).
		Where("id = ?", relationID).
		Update("is_current", false)
	if res.Error != nil {
		return fmt.Errorf("character store: deactivate: %w", res.Error)
	}
	if res.RowsAffected == 0 {
		return fmt.Errorf("character store: deactivate: %w", gorm.ErrRecordNotFound)
	}
	return nil
}

// ClearChapterReferences 解除指定章节在角色关系中的引用，保留关系历史与 is_current 状态。
func (s *Store) ClearChapterReferences(ctx context.Context, tx *gorm.DB, novelID, chapterID int64) error {
	db := s.DB
	if tx != nil {
		db = tx
	}
	if err := db.WithContext(ctx).
		Model(&CharacterRelation{}).
		Where("novel_id = ? AND chapter_id = ?", novelID, chapterID).
		Update("chapter_id", nil).Error; err != nil {
		return fmt.Errorf("character store: clear chapter reference: %w", err)
	}
	return nil
}

// ChapterDeletionBlockers 返回关联到指定章节的角色关系历史。
func (s *Store) ChapterDeletionBlockers(ctx context.Context, novelID, chapterID int64) ([]deletion.Blocker, error) {
	var relations []CharacterRelation
	if err := s.DB.WithContext(ctx).
		Where("novel_id = ? AND chapter_id = ?", novelID, chapterID).
		Order("id ASC").
		Find(&relations).Error; err != nil {
		return nil, fmt.Errorf("character store: query chapter deletion blockers: %w", err)
	}

	blockers := make([]deletion.Blocker, 0, len(relations))
	for _, relation := range relations {
		blockers = append(blockers, deletion.Blocker{Kind: "character_relation", ID: relation.ID, Label: relation.RelationDescribe})
	}
	return blockers, nil
}
