//go:build windows

package platform

import (
	"fmt"
	"path/filepath"
	"strings"

	"golang.org/x/sys/windows"
)

// FreeDiskBytes 返回 path 所在分区的可用字节数。
func FreeDiskBytes(path string) (int64, error) {
	ptr, err := windows.UTF16PtrFromString(path)
	if err != nil {
		return 0, fmt.Errorf("platform: 转换路径 %s: %w", path, err)
	}
	var free, total, totalFree uint64
	if err := windows.GetDiskFreeSpaceEx(ptr, &free, &total, &totalFree); err != nil {
		return 0, fmt.Errorf("platform: 查询磁盘空间 %s: %w", path, err)
	}
	return int64(free), nil
}

// SameVolume 判断两个路径是否位于同一个盘符。
func SameVolume(a, b string) (bool, error) {
	return strings.EqualFold(filepath.VolumeName(a), filepath.VolumeName(b)), nil
}
