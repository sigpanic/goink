#!/bin/bash
set -euo pipefail

OS=$(uname -s)
RUNTIME_DIR="${RUNTIME_DIR:-build/runtime}"
GIT_VERSION="2.47.1"

download_mingit() {
    local url="https://github.com/git-for-windows/git/releases/download/v${GIT_VERSION}.windows.2/MinGit-${GIT_VERSION}.2-64-bit.zip"

    mkdir -p "$RUNTIME_DIR/git"
    rm -rf "$RUNTIME_DIR/git"/*
    echo "下载 MinGit ${GIT_VERSION}..."

    curl -fsSL --retry 3 --connect-timeout 30 -o /tmp/mingit.zip "$url"

    # 校验下载的不是 HTML 错误页
    if file /tmp/mingit.zip | grep -qi "html"; then
        echo "错误: 下载的内容是 HTML 页面，非有效压缩包"
        head -5 /tmp/mingit.zip
        exit 1
    fi

    # Git for Windows 2.56.1.windows.2 起其 Git Bash 不再提供 unzip，改用 Windows 自带 bsdtar
    # （保留 zip 内目录结构，MinGit 的 cmd/ mingw64/ usr/ 直接在根目录）
    /c/Windows/System32/tar.exe -xf "$(cygpath -w /tmp/mingit.zip)" -C "$(cygpath -w "$RUNTIME_DIR/git")"
    rm -f /tmp/mingit.zip
    echo "MinGit → $RUNTIME_DIR/git"
}

copy_native_git() {
    # Linux: 直接复制系统 git（AppImage 打包时由 linuxdeploy 处理依赖）
    # macOS: 复制 Xcode CLT 的 git（Universal Binary, 只依赖系统库, 复制后可独立运行）
    local git_bin
    if [[ "$(uname -s)" == "Darwin" ]]; then
        if [ -x "/Library/Developer/CommandLineTools/usr/bin/git" ]; then
            git_bin="/Library/Developer/CommandLineTools/usr/bin/git"
        else
            echo "错误: 未找到 Command Line Tools git，请先安装 CLT"
            exit 1
        fi
    else
        git_bin=$(which git 2>/dev/null || echo "/usr/bin/git")
    fi
    if [ ! -f "$git_bin" ]; then
        echo "错误: 未找到系统 Git，请先安装 Git"
        exit 1
    fi
    mkdir -p "$RUNTIME_DIR/git"
    cp "$git_bin" "$RUNTIME_DIR/git/git"
    chmod +x "$RUNTIME_DIR/git/git"
    echo "Git → $RUNTIME_DIR/git/git ($(du -h "$RUNTIME_DIR/git/git" | cut -f1))"
}

case "${OS}" in
    MINGW*|MSYS*|CYGWIN*) download_mingit ;;
    Linux)                 copy_native_git ;;
    Darwin)                copy_native_git ;;
    *)                     echo "不支持的操作系统: $OS"; exit 1 ;;
esac
