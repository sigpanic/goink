// Package base 定义 usercontext 的底层契约：上下文项类型与各类型子包实现的编解码接口。
//
// 本包只依赖标准库。父包 usercontext 与各类型子包都依赖本包，子包不反向依赖父包，
// 因此新增类型只需实现 Codec 并在父包注册，不会形成循环依赖。
package base

import "encoding/json"

// Item 是写入 messages.extra_metadata.user_context.items 的联合项。
//
// Offset 与 Placeholder 描述该项在用户消息正文中的位置，只用于前端展示，
// 不参与模型渲染：Offset 是占位起始的码点下标，Placeholder 是占位文本本身，
// 展示时按 content[Offset:Offset+len(Placeholder)] 替换成 chip。
// 两者缺省（0 与空串）表示旧数据没有位置信息，展示回退到「chip 在上」。
type Item struct {
	Type        string          `json:"type"`
	V           int             `json:"v"`
	Offset      int             `json:"offset"`
	Placeholder string          `json:"placeholder,omitempty"`
	Data        json.RawMessage `json:"data"`
}

// Codec 由每种上下文类型的子包实现。
//
// Parse 校验客户端入参，返回规范化后的 Item 与计入消息总上限的字数；
// Render 按版本分派到冻结的渲染器；TitleSeed 在用户没有输入文字时提供标题素材。
type Codec interface {
	Type() string
	RenderVersion() int
	Parse(index int, raw json.RawMessage) (Item, int, error)
	Render(version int, raw json.RawMessage) (string, error)
	TitleSeed(raw json.RawMessage, limit int) string
}
