package usercontext

import (
	"log/slog"
	"strings"
)

// 编排器按 render_v 分派。已发布版本永久冻结，只能新增版本，不能修改旧版本行为。
var orchestrators = map[int]func(*Context) (string, error){
	1: renderV1,
}

// Render 把已存上下文渲染成模型输入。
// 只读 item 与冻结的渲染器，不访问外部状态，同一份数据始终得到相同文本。
func Render(ctx *Context) (string, error) {
	if ctx == nil || len(ctx.Items) == 0 {
		return "", nil
	}
	orchestrate, ok := orchestrators[ctx.RenderV]
	if !ok {
		orchestrate = orchestrators[highestVersion(orchestrators)]
		slog.Warn("usercontext: 未知的编排版本，回退到最新版本", "version", ctx.RenderV)
	}
	return orchestrate(ctx)
}

func renderV1(ctx *Context) (string, error) {
	blocks := make([]string, 0, len(ctx.Items))
	for _, item := range ctx.Items {
		codec, ok := codecs[item.Type]
		if !ok {
			slog.Warn("usercontext: 未知的 item 类型，已跳过", "type", item.Type)
			continue
		}
		text, err := codec.Render(item.V, item.Data)
		if err != nil {
			return "", err
		}
		if text != "" {
			blocks = append(blocks, text)
		}
	}
	return strings.Join(blocks, "\n\n"), nil
}

func highestVersion[T any](versions map[int]T) int {
	highest := 0
	for version := range versions {
		if version > highest {
			highest = version
		}
	}
	return highest
}
