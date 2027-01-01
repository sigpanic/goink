package base

import (
	"fmt"
	"strings"
	"unicode/utf8"
)

// TruncateRunes 按 rune 截断文本，避免切碎多字节字符。limit <= 0 时不截断。
func TruncateRunes(text string, limit int) string {
	if limit <= 0 || utf8.RuneCountInString(text) <= limit {
		return text
	}
	return string([]rune(text)[:limit])
}

// EscapeTagText 只转义会破坏标签边界的字符，其余原文保持可读。
func EscapeTagText(text string) string {
	text = strings.ReplaceAll(text, "&", "&amp;")
	return strings.ReplaceAll(text, "<", "&lt;")
}

// FormatLineRange 把起止行号格式化成「第 3 行」或「第 3–5 行」。
func FormatLineRange(start, end int) string {
	if end <= start {
		return fmt.Sprintf("第 %d 行", start)
	}
	return fmt.Sprintf("第 %d–%d 行", start, end)
}
