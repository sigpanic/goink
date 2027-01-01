package app

import (
	"errors"

	"github.com/sigpanic/goink/internal/config"
	"github.com/sigpanic/goink/internal/storage"
)

// GetStorageStats 返回 DataDir、主库、向量库和每本小说的存储快照。
func (a *App) GetStorageStats() (*storage.StorageStats, error) {
	if a.db == nil {
		return nil, errors.New("数据库未初始化")
	}
	return storage.CollectStorageStats(a.ctx, a.db, a.vectorDB)
}

// VacuumMainDB 回收主库空闲页，供设置页“压缩主库”使用。
func (a *App) VacuumMainDB() (storage.VacuumResult, error) {
	if a.db == nil {
		return storage.VacuumResult{}, errors.New("数据库未初始化")
	}
	mainSQL, err := a.db.DB()
	if err != nil {
		return storage.VacuumResult{}, err
	}
	return storage.Vacuum(a.ctx, mainSQL, config.GlobalDBPath())
}
