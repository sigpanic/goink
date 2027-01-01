package quote

import (
	"encoding/json"
	"fmt"
	"strings"
	"unicode/utf8"

	"github.com/sigpanic/goink/internal/usercontext/base"
)

// renderV1 是引用渲染器的第 1 版，发布后禁止修改行为；需要新格式时新增版本文件。
func renderV1(raw json.RawMessage) (string, error) {
	return renderV1Limit(raw, MaxInjectRunes)
}

// renderV1Limit 允许显式指定截断长度，便于测试用小样本覆盖截断逻辑。
func renderV1Limit(raw json.RawMessage, limit int) (string, error) {
	var data Data
	if err := json.Unmarshal(raw, &data); err != nil {
		return "", fmt.Errorf("解析引用数据失败: %w", err)
	}
	total := utf8.RuneCountInString(data.Quote)
	body := data.Quote
	truncated := limit > 0 && total > limit
	if truncated {
		body = base.TruncateRunes(body, limit)
	}

	var b strings.Builder
	if data.Index > 0 {
		// 新数据带编号，与正文占位 [引用#N] 呼应；旧数据没有编号时保留原格式。
		fmt.Fprintf(&b, "【引用#%d】（%s %s）\n", data.Index,
			base.EscapeTagText(data.Path), base.FormatLineRange(data.LineStart, data.LineEnd))
	} else {
		b.WriteString("用户引用了以下原文（")
		b.WriteString(base.EscapeTagText(data.Path))
		b.WriteString("，")
		b.WriteString(base.FormatLineRange(data.LineStart, data.LineEnd))
		b.WriteString("）：\n")
	}
	b.WriteString("<quote>\n")
	b.WriteString(base.EscapeTagText(body))
	b.WriteString("\n</quote>")
	if truncated {
		fmt.Fprintf(&b, "\n\n（原文过长，以上为前 %d 字，全文共 %d 字）", limit, total)
	}
	if data.Note != "" {
		b.WriteString("\n\n用户对这段的批注：")
		b.WriteString(data.Note)
	}
	return b.String(), nil
}
