.PHONY: dev build frontend frontend-dev frontend-build clean deps package package-windows-zip lint lint-frontend lint-go

APP_NAME  := goink
VERSION   ?= $(shell git describe --tags --always --dirty 2>/dev/null || echo "dev")
BUILD_DIR := build
# 立即求值，在 deps、frontend 和 Windows 版本资源改写之前捕获源码状态。
BUILD_HASH := $(shell bash scripts/build-hash.sh)
LDFLAGS   := -X github.com/sigpanic/goink/internal/version.Version=$(VERSION) -X github.com/sigpanic/goink/internal/version.CommitHash=$(BUILD_HASH)

# 启动 Wails 开发模式（Go 后端 + Vite HMR 前端）
dev:
	@test -n "$(BUILD_HASH)" || { echo "无法读取构建 commit hash" >&2; exit 1; }
	wails dev -tags webkit2_41 -ldflags "-X github.com/sigpanic/goink/internal/version.CommitHash=$(BUILD_HASH)"

# 下载运行时依赖（Git + ONNX Runtime），已有则跳过
deps:
	@if [ ! -f "$(BUILD_DIR)/runtime/git/git" ] && [ ! -d "$(BUILD_DIR)/runtime/git/mingw64" ]; then \
		bash scripts/download-git.sh; \
	else \
		echo "Git runtime 已存在，跳过下载"; \
	fi
	@if [ ! -f "$(BUILD_DIR)/runtime/libonnxruntime.so" ] && [ ! -f "$(BUILD_DIR)/runtime/libonnxruntime.dylib" ] && [ ! -f "$(BUILD_DIR)/runtime/onnxruntime.dll" ]; then \
		bash scripts/download-onnx.sh; \
	else \
		echo "ONNX Runtime 已存在，跳过下载"; \
	fi

# 构建前端
frontend:
	cd frontend && npm ci && npm run build

# 生产构建（需先 deps）
# 动态注入版本号到 build/windows/info.json 的 fixed.file_version 和 fixed.product_version
# （Wails v2 读这个文件用 winres 生成 .syso 嵌入 goink.exe PE 版本资源），构建后恢复原文件
build: deps frontend
	@test -n "$(BUILD_HASH)" || { echo "无法读取构建 commit hash" >&2; exit 1; }
	@cp build/windows/info.json build/windows/info.json.bak && \
	trap 'mv build/windows/info.json.bak build/windows/info.json' EXIT && \
	VERSION_NUM=$$(V=$$(echo "$(VERSION)" | sed 's/^v//' | sed 's/-.*//'); if echo "$$V" | grep -qE '^[0-9]+\.[0-9]+\.[0-9]+$$'; then echo "$$V.0"; else echo "0.0.0.0"; fi) && \
	jq --arg v "$$VERSION_NUM" '.fixed.file_version = $$v | .fixed.product_version = $$v | .info."0000".FileVersion = $$v | .info."0000".ProductVersion = $$v' build/windows/info.json > build/windows/info.json.tmp && \
	mv build/windows/info.json.tmp build/windows/info.json && \
	wails build -tags webkit2_41 -o $(APP_NAME) -ldflags "$(LDFLAGS)"

# 纯前端开发（浏览器模式，后端不可用）
frontend-dev:
	cd frontend && npm run dev

# 纯前端构建
frontend-build:
	cd frontend && npm run build

# 前端 ESLint 检查（阻断 error，允许现有 warn）
lint-frontend:
	cd frontend && npx eslint .

# Go 后端 golangci-lint 检查（配置见 .golangci.yml）
lint-go:
	CGO_ENABLED=1 golangci-lint run --timeout=10m ./...

# 汇总：前端 + 后端 lint
lint: lint-frontend lint-go

# 代码统计（需安装 cloc）
stats:
	cloc --exclude-dir=node_modules,dist,wailsjs,build,python-master,goink-skills,dev_test,docs.local,release,assets,docs,.github,.githooks,.claude,.git \
		--not-match-f='(?i)(\.pb\.go$$|\.gen\.go$$|\.generated\.go$$|\.svg$$|\.png$$|\.jpg$$|\.ico$$)' \
		.

# 打包（按当前平台）
package:
	@case "$$(uname -s)" in \
		MINGW*|MSYS*|CYGWIN*) $(MAKE) package-windows ;; \
		Linux)                $(MAKE) package-linux ;; \
		Darwin)               $(MAKE) package-macos ;; \
		*) echo "请使用 package-windows / package-linux / package-macos"; exit 1 ;; \
	esac

# Windows Inno Setup 安装包
# 规范化 VERSION 为 4 段数字版本号（如 1.4.2 → 1.4.2.0），传给 setup.iss 的 VersionInfoVersion
package-windows: build
	@V=$$(echo "$(VERSION)" | sed 's/^v//' | sed 's/-.*//'); \
	if echo "$$V" | grep -qE '^[0-9]+\.[0-9]+\.[0-9]+$$'; then \
		VERSION_INFO=$$(awk -F. '{printf "%s.%s.%s.0", $$1, $$2, $$3}' <<< "$$V"); \
	else \
		VERSION_INFO="0.0.0.0"; \
	fi; \
	export VERSION=$(VERSION); \
	export VERSION_INFO; \
	iscc $(BUILD_DIR)/package/windows/setup.iss

# Windows 便携 ZIP（解压覆盖原目录即更新，不写注册表，适合放进云盘同步目录使用）
package-windows-zip: build
	bash $(BUILD_DIR)/package/windows/build-zip.sh $(VERSION)

# Linux AppImage
package-linux: build
	bash $(BUILD_DIR)/package/linux/build-appimage.sh $(VERSION)

# macOS DMG
package-macos: build
	bash $(BUILD_DIR)/package/macos/build-dmg.sh $(VERSION)

# 清理构建产物
clean:
ifeq ($(OS),Windows_NT)
	powershell -Command "Remove-Item -Recurse -Force frontend/dist, frontend/node_modules, $(BUILD_DIR)/runtime, $(BUILD_DIR)/dist, $(BUILD_DIR)/bin -ErrorAction SilentlyContinue"
	powershell -Command "Remove-Item -Force goink.exe -ErrorAction SilentlyContinue"
else
	rm -rf frontend/dist frontend/node_modules $(BUILD_DIR)/runtime $(BUILD_DIR)/dist $(BUILD_DIR)/bin $(APP_NAME)
endif
