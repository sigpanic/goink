package platform

import (
	"crypto/sha256"
	"encoding/hex"
	"os"
	"path"
	"path/filepath"
	"runtime"
	"strings"
)

// VectorDir 返回向量索引所在的机器本机目录。
//
// 目录布局：{base}/goink-local/<hash>/vectors
//   - Windows: %LOCALAPPDATA%
//   - Linux: $XDG_DATA_HOME，未设置时用 ~/.local/share
//   - macOS: ~/Library/Application Support
//
// <hash> 为 DataDir 绝对路径规范化后的短哈希，用于隔离多个 DataDir，避免
// vec_novel_N 表互相污染。平台本地目录不可用时回退到 {DataDir}/vectors，
// 保证功能仍然可用。
func VectorDir() string {
	home, _ := os.UserHomeDir()
	return resolveVectorDir(
		runtime.GOOS,
		DataDir(),
		os.Getenv("LOCALAPPDATA"),
		os.Getenv("XDG_DATA_HOME"),
		home,
	)
}

// resolveVectorDir 是 VectorDir 的纯函数实现，便于在非目标平台上测试三平台路径。
func resolveVectorDir(goos, dataDir, localAppData, xdgDataHome, home string) string {
	hash := vectorDirHash(goos, dataDir)
	fallback := filepath.Join(dataDir, "vectors")

	switch goos {
	case "windows":
		if localAppData == "" {
			return fallback
		}
		return filepath.Join(localAppData, "goink-local", hash, "vectors")
	case "darwin":
		if home == "" {
			return fallback
		}
		return filepath.Join(home, "Library", "Application Support", "goink-local", hash, "vectors")
	default:
		// XDG 规范要求相对路径视为无效，忽略后回退到 ~/.local/share。
		if xdgDataHome != "" && path.IsAbs(xdgDataHome) {
			return filepath.Join(xdgDataHome, "goink-local", hash, "vectors")
		}
		if home == "" {
			return fallback
		}
		return filepath.Join(home, ".local", "share", "goink-local", hash, "vectors")
	}
}

// vectorDirHash 返回 DataDir 的短哈希。Windows 路径大小写不敏感且反斜杠和
// 正斜杠等价，先统一成 /、转小写再 path.Clean，保证同一数据目录在不同平台和
// 不同写法下生成同一个向量目录。
func vectorDirHash(goos, dataDir string) string {
	normalized := dataDir
	if goos == "windows" {
		normalized = strings.ReplaceAll(normalized, "\\", "/")
		normalized = strings.ToLower(normalized)
	}
	normalized = path.Clean(normalized)
	sum := sha256.Sum256([]byte(normalized))
	return hex.EncodeToString(sum[:])[:8]
}
