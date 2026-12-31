package usercontext

import (
	"encoding/json"
	"strings"
	"testing"

	"github.com/sigpanic/goink/internal/usercontext/quote"
	"github.com/stretchr/testify/require"
)

func TestRenderJoinsItemsInOrder(t *testing.T) {
	ctx := &Context{
		V: SchemaVersion, RenderV: RenderVersion,
		Items: []Item{
			quoteItem(t, quote.Data{ID: "q_1", Path: "chapters/012.md", LineStart: 1, LineEnd: 2, Quote: "第一段", Note: "批注一"}),
			quoteItem(t, quote.Data{ID: "q_2", Path: "outlines/012.md", LineStart: 3, LineEnd: 4, Quote: "第二段"}),
		},
	}
	got, err := Render(ctx)
	require.NoError(t, err)
	require.Contains(t, got, "第一段")
	require.Contains(t, got, "第二段")
	require.Contains(t, got, "第一段\n</quote>")
	require.Contains(t, got, "</quote>\n\n用户对这段的批注：批注一")
	// 保持输入顺序：第一段 → 批注一 → 第二段。
	first := strings.Index(got, "第一段")
	note := strings.Index(got, "批注一")
	second := strings.Index(got, "第二段")
	require.True(t, first >= 0 && first < note && note < second, "渲染顺序不正确: %q", got)
}

func TestRenderSkipsUnknownType(t *testing.T) {
	ctx := &Context{
		V: SchemaVersion, RenderV: RenderVersion,
		Items: []Item{{Type: "skill", V: 1, Data: json.RawMessage(`{}`)}},
	}
	got, err := Render(ctx)
	require.NoError(t, err)
	require.Empty(t, got)
}

func TestRenderPropagatesItemErrors(t *testing.T) {
	ctx := &Context{
		V: SchemaVersion, RenderV: RenderVersion,
		Items: []Item{{Type: quote.Type, V: quote.RenderVersion, Data: json.RawMessage(`"broken"`)}},
	}
	_, err := Render(ctx)
	require.Error(t, err)
}

func TestRenderFallsBackForUnknownOrchestrator(t *testing.T) {
	ctx := &Context{
		V: SchemaVersion, RenderV: 99,
		Items: []Item{quoteItem(t, quote.Data{ID: "q_1", Path: "chapters/012.md", LineStart: 1, LineEnd: 1, Quote: "正文"})},
	}
	got, err := Render(ctx)
	require.NoError(t, err)
	require.Contains(t, got, "<quote>\n正文\n</quote>")
}

func TestRenderEmpty(t *testing.T) {
	got, err := Render(nil)
	require.NoError(t, err)
	require.Empty(t, got)

	got, err = Render(&Context{V: SchemaVersion, RenderV: RenderVersion})
	require.NoError(t, err)
	require.Empty(t, got)
}

func quoteItem(t *testing.T, data quote.Data) Item {
	t.Helper()
	return Item{Type: quote.Type, V: quote.RenderVersion, Data: mustJSON(t, data)}
}
