//go:build !windows

package platform

import (
	"fmt"
	"os"
	"syscall"
)

// FreeDiskBytes 返回 path 所在分区的可用字节数。
func FreeDiskBytes(path string) (int64, error) {
	var stat syscall.Statfs_t
	if err := syscall.Statfs(path, &stat); err != nil {
		return 0, fmt.Errorf("platform: 查询磁盘空间 %s: %w", path, err)
	}
	return int64(uint64(stat.Bavail) * uint64(stat.Bsize)), nil
}

// SameVolume 判断两个路径是否位于同一分区。
func SameVolume(a, b string) (bool, error) {
	aInfo, err := os.Stat(a)
	if err != nil {
		return false, fmt.Errorf("platform: stat %s: %w", a, err)
	}
	bInfo, err := os.Stat(b)
	if err != nil {
		return false, fmt.Errorf("platform: stat %s: %w", b, err)
	}
	aStat, ok := aInfo.Sys().(*syscall.Stat_t)
	if !ok {
		return false, fmt.Errorf("platform: 无法读取 %s 的设备信息", a)
	}
	bStat, ok := bInfo.Sys().(*syscall.Stat_t)
	if !ok {
		return false, fmt.Errorf("platform: 无法读取 %s 的设备信息", b)
	}
	return uint64(aStat.Dev) == uint64(bStat.Dev), nil
}
