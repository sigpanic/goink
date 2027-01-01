package skill

import (
	"encoding/json"
	"fmt"
	"strings"

	"github.com/sigpanic/goink/internal/usercontext/base"
)

// renderV1 是技能渲染器的第 1 版，发布后禁止修改行为；需要新格式时新增版本文件。
// 用户消息正文里对应位置保留 [skill name] 占位，各 mode 的文案都点明这层对应关系，
// 并在前端提供路径时告知技能文件位置，便于模型按需读取或修改。
func renderV1(raw json.RawMessage) (string, error) {
	var data Data
	if err := json.Unmarshal(raw, &data); err != nil {
		return "", fmt.Errorf("解析技能数据失败: %w", err)
	}
	name := base.EscapeTagText(data.Name)

	var b strings.Builder
	b.WriteString("用户消息中的 [skill ")
	b.WriteString(name)
	b.WriteString("] 对应")
	switch data.Mode {
	case "always":
		b.WriteString("常驻技能「")
		b.WriteString(name)
		b.WriteString("」")
		writeLocation(&b, data.Path)
		b.WriteString("，其完整内容已在本次对话开头注入，请严格遵循。")
	case "manual":
		b.WriteString("快捷指令「")
		b.WriteString(name)
		b.WriteString("」")
		writeLocation(&b, data.Path)
		b.WriteString("。请根据该指令的内容和用户需求进行工作。\n\n---\n")
		b.WriteString(base.EscapeTagText(data.Content))
		b.WriteString("\n---")
	default:
		b.WriteString("技能「")
		b.WriteString(name)
		b.WriteString("」")
		writeLocation(&b, data.Path)
		b.WriteString("。请根据该技能的定义和用户需求进行工作。\n\n---\n")
		b.WriteString(base.EscapeTagText(data.Content))
		b.WriteString("\n---")
	}
	return "<system-reminder>\n" + b.String() + "\n</system-reminder>", nil
}

// writeLocation 输出技能文件位置；前端未提供路径时整句省略。
func writeLocation(b *strings.Builder, path string) {
	if path == "" {
		return
	}
	b.WriteString("，技能文件位于 ")
	b.WriteString(base.EscapeTagText(path))
}
