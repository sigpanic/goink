// Package quote 实现「引用正文片段」这一上下文类型。
//
// 本包实现 base.Codec，只依赖 base 与标准库，不引用父包 usercontext：
// 父包负责按 type 注册与编排，子包负责自己的数据校验、版本和渲染器。
package quote

import (
	"encoding/json"
	"fmt"
	"strings"
	"unicode/utf8"

	"github.com/sigpanic/goink/internal/usercontext/base"
)

const (
	// Type 是写入 item.type 的类型名。
	Type = "quote"
	// RenderVersion 是当前引用的渲染器版本。
	RenderVersion = 1
	// MaxRunes 限制单条引用保存的原文长度。
	MaxRunes = 20000
	// MaxPathLength 限制来源路径的字节长度。
	MaxPathLength = 512
)

// Data 是一条引用项的数据结构。
// Index 是引用在本条消息内的编号，与正文占位 [引用#N] 中的 N 一致；
// 编号在插入时分配，删除中间引用不重排，因此不能按数组顺序推算。
type Data struct {
	ID        string `json:"id"`
	Index     int    `json:"index,omitempty"`
	Path      string `json:"path"`
	LineStart int    `json:"line_start"`
	LineEnd   int    `json:"line_end"`
	Quote     string `json:"quote"`
	Note      string `json:"note,omitempty"`
}

// Codec 实现 base.Codec，由父包在类型注册表中登记。
type Codec struct{}

// Type 返回写入 item.type 的类型名。
func (Codec) Type() string { return Type }

// RenderVersion 返回当前渲染器版本，父包据此写入 item.v。
func (Codec) RenderVersion() int { return RenderVersion }

// Parse 校验前端传入的一条引用，返回规范化后的 Item 与计入总上限的字数。
// index 是该条在当前消息中的序号（从 0 开始），用于生成缺省 ID 和报错定位。
func (Codec) Parse(index int, raw json.RawMessage) (base.Item, int, error) {
	data, size, err := parseData(index, raw)
	if err != nil {
		return base.Item{}, 0, err
	}
	canonical, err := json.Marshal(data)
	if err != nil {
		return base.Item{}, 0, fmt.Errorf("编码引用数据失败: %w", err)
	}
	return base.Item{Type: Type, V: RenderVersion, Data: canonical}, size, nil
}

// TitleSeed 返回引用原文的前 limit 字，用于用户没有输入文字时的自动标题。
func (Codec) TitleSeed(raw json.RawMessage, limit int) string {
	var data Data
	if err := json.Unmarshal(raw, &data); err != nil {
		return ""
	}
	return base.TruncateRunes(strings.TrimSpace(data.Quote), limit)
}

func parseData(index int, raw json.RawMessage) (Data, int, error) {
	var data Data
	if err := json.Unmarshal(raw, &data); err != nil {
		return Data{}, 0, fmt.Errorf("第 %d 条引用格式无效: %w", index+1, err)
	}
	data.Path = strings.TrimSpace(data.Path)
	data.Quote = strings.TrimSpace(data.Quote)
	data.Note = strings.TrimSpace(data.Note)
	if data.Path == "" || len(data.Path) > MaxPathLength || strings.ContainsAny(data.Path, "\r\n") {
		return Data{}, 0, fmt.Errorf("第 %d 条引用的文件路径无效", index+1)
	}
	if data.Quote == "" {
		return Data{}, 0, fmt.Errorf("第 %d 条引用没有原文", index+1)
	}
	if data.LineStart < 1 || data.LineEnd < data.LineStart {
		return Data{}, 0, fmt.Errorf("第 %d 条引用的行号无效", index+1)
	}
	quoteRunes := utf8.RuneCountInString(data.Quote)
	if quoteRunes > MaxRunes {
		return Data{}, 0, fmt.Errorf("第 %d 条引用过长：%d 字，上限 %d 字", index+1, quoteRunes, MaxRunes)
	}
	if data.ID == "" {
		data.ID = fmt.Sprintf("q_%d", index+1)
	}
	if data.Index <= 0 {
		// 旧客户端不带编号时按数组顺序兜底；新客户端总会显式传入。
		data.Index = index + 1
	}
	return data, quoteRunes + utf8.RuneCountInString(data.Note), nil
}
