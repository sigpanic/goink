#!/bin/bash
set -euo pipefail

# 构建 Windows 便携 ZIP 发行包。
# 用法: bash build/package/windows/build-zip.sh <version>（在仓库根目录执行）
# 产出: build/dist/goink-v<version>-windows-amd64-portable.zip
#
# 与 Inno Setup 安装包（setup.iss）的区别：不写注册表、不需要管理员权限，解压即用。
# 目标场景是把整个 Goink 目录放在云盘同步目录（如 Google Drive）跨设备使用：
# 更新时退出程序、把新 ZIP 解压到同一目录覆盖同名文件即可，数据不受影响。
#
# 包内结构与安装包保持一致：
#   goink.exe
#   vcruntime140.dll / vcruntime140_1.dll / msvcp140.dll
#   runtime/（MinGit + onnxruntime.dll + models/）
#
# 两个容易踩的坑：
# 1. 根目录必须扁平。用户是把 ZIP 解压到已有 Goink 目录覆盖同名文件，
#    如果包内套一层 goink-vX.Y.Z/ 目录，解压后会变成 Goink/goink-vX.Y.Z/...，覆盖不到原文件。
# 2. 三个 VC++ Runtime DLL 必须在 goink.exe 同目录。Windows 加载器解析 onnxruntime.dll
#    的依赖时从 exe 目录（标准搜索顺序第 1 位）查找，不搜 dll 所在目录。

VERSION="${1:-dev}"
DIST_DIR="build/dist"
STAGE_DIR="build/zip/windows-portable"
ZIP_NAME="goink-v${VERSION}-windows-amd64-portable.zip"
OUT="${DIST_DIR}/${ZIP_NAME}"
# Git for Windows 2.56.1.windows.2 起 Git Bash 不再提供 zip/unzip，统一用 Windows 自带的
# bsdtar：-a 按扩展名生成 zip，-tf 可列出 zip 内容做自检。
TAR_BIN="${TAR_BIN:-/c/Windows/System32/tar.exe}"

if [ ! -x "$TAR_BIN" ]; then
	echo "错误: 找不到 $TAR_BIN，便携 ZIP 只能在 Windows（Git Bash）下打包" >&2
	exit 1
fi

if [ ! -f "build/bin/goink.exe" ]; then
	echo "错误: build/bin/goink.exe 不存在，请先执行 wails build" >&2
	exit 1
fi

if [ ! -d "build/runtime" ]; then
	echo "错误: build/runtime/ 不存在，请先执行 make deps" >&2
	exit 1
fi

rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR" "$DIST_DIR"

# 主程序
cp "build/bin/goink.exe" "$STAGE_DIR/"

# 运行时依赖：MinGit、onnxruntime.dll、models/
cp -r "build/runtime" "$STAGE_DIR/runtime"

# VC++ Runtime DLL 额外摊到根目录（runtime/ 里那份保留，与安装器 Excludes 的差异只是多占不到 1MB）
for dll in vcruntime140.dll vcruntime140_1.dll msvcp140.dll; do
	if [ ! -f "build/runtime/$dll" ]; then
		echo "错误: build/runtime/$dll 缺失（VC++ Runtime 未捆绑）" >&2
		exit 1
	fi
	cp "build/runtime/$dll" "$STAGE_DIR/"
done

rm -f "$OUT"
# cygpath 把相对路径转成 Windows 绝对路径，避免 bsdtar 在切换目录后解析错路径。
OUT_WIN="$(cygpath -w "$PWD/$OUT")"
# 用 * 展开顶层条目逐个写入，避免 bsdtar 生成 ./goink.exe 这种带前缀的条目名。
(
	cd "$STAGE_DIR"
	"$TAR_BIN" -a -c -f "$OUT_WIN" -- *
)

# 自检：能列出说明 zip 格式正常，且根目录必须是扁平结构
"$TAR_BIN" -tf "$OUT_WIN" | grep -qx "goink.exe" || {
	echo "错误: ZIP 根目录缺少 goink.exe（打包结果不是扁平结构）" >&2
	exit 1
}

echo "便携 ZIP → $OUT ($(ls -lh "$OUT" | awk '{print $5}'))"
