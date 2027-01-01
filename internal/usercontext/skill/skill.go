// Package skill 实现「斜杠调用技能」这一上下文类型。
//
// 技能正文由前端在插入节点时从 skill 文件快照，连同 name/mode/path 一起提交；
// 服务端只做规范化与校验，注入文本始终由本包的版本化渲染器生成。
// 正文按原文保存（含 YAML frontmatter），随消息落库，历史消息不随 skill 文件后续修改而变化。
package skill

import (
	"encoding/json"
	"fmt"
	"strings"
	"unicode/utf8"

	"github.com/sigpanic/goink/internal/usercontext/base"
)

const (
	// Type 是写入 item.type 的类型名。
	Type = "skill"
	// RenderVersion 是当前技能的渲染器版本。
	RenderVersion = 1
	// MaxRunes 限制单条技能正文快照的长度，超出按 rune 截断。
	MaxRunes = 100000
	// MaxNameRunes 限制技能名长度。
	MaxNameRunes = 200
	// MaxPathLength 限制技能文件路径的字节长度。
	MaxPathLength = 512
)

// Data 是一条技能项的数据结构。Mode 取值与 skill 包一致：auto / manual / always。
// Path 是技能文件的读取路径，随渲染一起告诉模型技能在哪个文件，便于它按需修改；
// 为空表示前端没有提供（旧客户端）。
type Data struct {
	Name    string `json:"name"`
	Mode    string `json:"mode"`
	Path    string `json:"path,omitempty"`
	Content string `json:"content,omitempty"`
}

// Codec 实现 base.Codec，由父包在类型注册表中登记。
type Codec struct{}

// Type 返回写入 item.type 的类型名。
func (Codec) Type() string { return Type }

// RenderVersion 返回当前渲染器版本，父包据此写入 item.v。
func (Codec) RenderVersion() int { return RenderVersion }

// Parse 校验前端提交的一条技能上下文，返回规范化后的 Item 与计入总上限的字数。
// index 是该条在当前消息中的序号（从 0 开始），仅用于报错定位。
func (Codec) Parse(index int, raw json.RawMessage) (base.Item, int, error) {
	var data Data
	if err := json.Unmarshal(raw, &data); err != nil {
		return base.Item{}, 0, fmt.Errorf("第 %d 条技能格式无效: %w", index+1, err)
	}
	normalized, err := NewData(data.Name, data.Mode, data.Content)
	if err != nil {
		return base.Item{}, 0, fmt.Errorf("第 %d 条技能无效: %w", index+1, err)
	}
	normalized.Path, err = normalizePath(data.Path)
	if err != nil {
		return base.Item{}, 0, fmt.Errorf("第 %d 条技能无效: %w", index+1, err)
	}
	if normalized.Mode == "always" {
		// 常驻技能正文已在会话开头注入，这里不再快照，渲染器只输出提醒。
		normalized.Content = ""
	}
	canonical, err := json.Marshal(normalized)
	if err != nil {
		return base.Item{}, 0, fmt.Errorf("编码技能数据失败: %w", err)
	}
	return base.Item{Type: Type, V: RenderVersion, Data: canonical},
		utf8.RuneCountInString(normalized.Content), nil
}

// TitleSeed 不参与自动标题素材。
func (Codec) TitleSeed(raw json.RawMessage, limit int) string { return "" }

// NewData 规范化为可存储的技能快照，超长正文按 rune 截断并标注。
func NewData(name, mode, content string) (Data, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return Data{}, fmt.Errorf("技能名称不能为空")
	}
	if utf8.RuneCountInString(name) > MaxNameRunes {
		name = string([]rune(name)[:MaxNameRunes])
	}
	switch mode {
	case "always", "manual", "auto":
	default:
		mode = "auto"
	}
	total := utf8.RuneCountInString(content)
	if total > MaxRunes {
		content = string([]rune(content)[:MaxRunes]) +
			fmt.Sprintf("\n\n（技能内容过长，以上为前 %d 字，全文共 %d 字）", MaxRunes, total)
	}
	return Data{Name: name, Mode: mode, Content: content}, nil
}

// normalizePath 校验并规范化技能文件路径，空路径表示前端未提供。
// 只接受三种来源前缀：客户端可以往里塞任意路径，而这段路径会进入注入文案，
// 不加白名单等于允许它把模型引向别的文件。
func normalizePath(raw string) (string, error) {
	path := strings.TrimSpace(raw)
	if path == "" {
		return "", nil
	}
	invalid := fmt.Errorf("技能文件路径无效")
	if len(path) > MaxPathLength || strings.ContainsAny(path, "\r\n") || strings.Contains(path, "..") {
		return "", invalid
	}
	switch {
	case strings.HasPrefix(path, "skills/"),
		strings.HasPrefix(path, "~/.goink/skills/"),
		strings.HasPrefix(path, "/builtin/skills/"):
	default:
		return "", invalid
	}
	if !strings.HasSuffix(path, ".md") {
		return "", invalid
	}
	return path, nil
}
