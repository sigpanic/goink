// Package usercontext 保存并渲染附加在用户消息上的结构化上下文。
//
// 只持久化结构，不落库渲染结果；发往模型的文本由版本化渲染器在请求时生成。
// 每种类型放在独立子包中（例如 usercontext/quote），实现 base.Codec 后由本包注册。
// 子包只依赖 base，不反向依赖本包，避免类型实现与编排之间形成循环依赖。
package usercontext

import (
	"encoding/json"
	"fmt"
	"strings"
	"unicode/utf8"

	"github.com/sigpanic/goink/internal/usercontext/base"
	"github.com/sigpanic/goink/internal/usercontext/quote"
	"github.com/sigpanic/goink/internal/usercontext/skill"
)

const (
	// SchemaVersion 是 user_context 数据结构的当前版本。
	SchemaVersion = 1
	// RenderVersion 是消息级编排器的当前版本。
	RenderVersion = 1
	// MaxTotalRunes 限制单条消息所有 item 的正文合计长度。
	MaxTotalRunes = 50000
)

// Item 是上下文联合项，具体 data 结构由对应类型子包定义。
type Item = base.Item

// codecs 是类型注册表。新增类型时在此登记对应子包的 Codec 实现。
var codecs = map[string]base.Codec{
	quote.Type: quote.Codec{},
	skill.Type: skill.Codec{},
}

// clientTypes 是允许客户端传入的类型白名单。技能正文由前端快照后传入，
// 但注入文本始终由服务端模板生成，避免前端伪造 <system-reminder> 结构。
var clientTypes = map[string]bool{
	quote.Type: true,
	skill.Type: true,
}

// Context 是写入 messages.extra_metadata.user_context 的规范化结构。
type Context struct {
	V       int    `json:"v"`
	RenderV int    `json:"render_v"`
	Items   []Item `json:"items"`
}

// inputContext 对应前端入参。客户端传来的版本号一律忽略，由服务端写入。
type inputContext struct {
	Items []inputItem `json:"items"`
}

type inputItem struct {
	Type        string          `json:"type"`
	Offset      int             `json:"offset"`
	Placeholder string          `json:"placeholder"`
	Data        json.RawMessage `json:"data"`
}

// Parse 校验前端传入的上下文，按类型交给注册的 Codec 并返回规范化结构。
// content 是用户消息正文，用于校验各项 offset / placeholder 与正文一致；
// 空输入表示该消息不带上下文。
func Parse(raw, content string) (*Context, error) {
	if strings.TrimSpace(raw) == "" {
		return nil, nil
	}
	var input inputContext
	if err := json.Unmarshal([]byte(raw), &input); err != nil {
		return nil, fmt.Errorf("解析上下文失败: %w", err)
	}
	runes := []rune(content)
	ctx := &Context{V: SchemaVersion, RenderV: RenderVersion}
	total := 0
	for i, item := range input.Items {
		if !clientTypes[item.Type] {
			return nil, fmt.Errorf("不支持的上下文类型: %q", item.Type)
		}
		codec, ok := codecs[item.Type]
		if !ok {
			return nil, fmt.Errorf("不支持的上下文类型: %q", item.Type)
		}
		if err := checkPlacement(i, item.Offset, item.Placeholder, runes); err != nil {
			return nil, err
		}
		parsed, size, err := codec.Parse(i, item.Data)
		if err != nil {
			return nil, err
		}
		parsed.Offset = item.Offset
		parsed.Placeholder = item.Placeholder
		total += size
		if total > MaxTotalRunes {
			return nil, fmt.Errorf("上下文内容过长：合计 %d 字，上限 %d 字", total, MaxTotalRunes)
		}
		ctx.Items = append(ctx.Items, parsed)
	}
	if len(ctx.Items) == 0 {
		return nil, nil
	}
	return ctx, nil
}

// checkPlacement 校验占位位置落在正文内，且正文该区间确实是占位文本。
// 旧数据没有位置信息（offset=0、placeholder 为空）时不做约束。
func checkPlacement(index, offset int, placeholder string, runes []rune) error {
	if offset < 0 {
		return fmt.Errorf("第 %d 条上下文的位置无效", index+1)
	}
	if placeholder == "" {
		if offset > len(runes) {
			return fmt.Errorf("第 %d 条上下文的位置超出正文范围", index+1)
		}
		return nil
	}
	end := offset + utf8.RuneCountInString(placeholder)
	if end > len(runes) || string(runes[offset:end]) != placeholder {
		return fmt.Errorf("第 %d 条上下文的位置与正文不一致", index+1)
	}
	return nil
}

// Decode 从已存 metadata 还原结构，不做客户端校验：旧版本写入的数据必须继续可用，
// 未知类型和版本交给 Render 处理。
func Decode(raw json.RawMessage) (*Context, error) {
	if len(raw) == 0 {
		return nil, nil
	}
	var ctx Context
	if err := json.Unmarshal(raw, &ctx); err != nil {
		return nil, fmt.Errorf("解析已存上下文失败: %w", err)
	}
	if len(ctx.Items) == 0 {
		return nil, nil
	}
	if ctx.V <= 0 {
		ctx.V = SchemaVersion
	}
	if ctx.RenderV <= 0 {
		ctx.RenderV = RenderVersion
	}
	return &ctx, nil
}

// TitleSeed 在用户没有输入文字时提供标题素材，取第一个有效引用项的前 50 字。
func (c *Context) TitleSeed() string {
	if c == nil {
		return ""
	}
	for _, item := range c.Items {
		codec, ok := codecs[item.Type]
		if !ok {
			continue
		}
		if seed := codec.TitleSeed(item.Data, 50); seed != "" {
			return seed
		}
	}
	return ""
}
