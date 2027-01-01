package usercontext

import (
	"encoding/json"
	"strings"
	"testing"
	"unicode/utf8"

	"github.com/sigpanic/goink/internal/usercontext/quote"
	"github.com/sigpanic/goink/internal/usercontext/skill"
	"github.com/stretchr/testify/require"
)

func TestParseEmpty(t *testing.T) {
	for _, raw := range []string{"", "   ", `{"items":[]}`} {
		ctx, err := Parse(raw, "")
		require.NoError(t, err)
		require.Nil(t, ctx)
	}
}

func TestParseCanonicalizes(t *testing.T) {
	raw := `{
		"v": 99,
		"render_v": 42,
		"items": [{
			"type": "quote",
			"v": 77,
			"offset": 2,
			"placeholder": "[引用#1]",
			"data": {
				"path": " chapters/012.md ",
				"line_start": 45,
				"line_end": 47,
				"quote": "  他慢慢地走过去……  ",
				"note": " 这句太拖沓 "
			}
		}]
	}`
	ctx, err := Parse(raw, "把 [引用#1] 改得紧凑些")
	require.NoError(t, err)
	require.NotNil(t, ctx)
	require.Equal(t, SchemaVersion, ctx.V)
	require.Equal(t, RenderVersion, ctx.RenderV)
	require.Len(t, ctx.Items, 1)
	require.Equal(t, quote.Type, ctx.Items[0].Type)
	require.Equal(t, quote.RenderVersion, ctx.Items[0].V)
	require.Equal(t, 2, ctx.Items[0].Offset)
	require.Equal(t, "[引用#1]", ctx.Items[0].Placeholder)

	var data quote.Data
	require.NoError(t, json.Unmarshal(ctx.Items[0].Data, &data))
	require.Equal(t, "q_1", data.ID)
	require.Equal(t, 1, data.Index)
	require.Equal(t, "chapters/012.md", data.Path)
	require.Equal(t, "他慢慢地走过去……", data.Quote)
	require.Equal(t, "这句太拖沓", data.Note)
}

func TestParseAcceptsSkillItem(t *testing.T) {
	raw := `{"items":[{
		"type": "skill",
		"offset": 0,
		"placeholder": "[skill style]",
		"data": {"name": " style ", "mode": "manual", "content": "技能正文"}
	}]}`
	ctx, err := Parse(raw, "[skill style] 帮我改得紧凑些")
	require.NoError(t, err)
	require.Len(t, ctx.Items, 1)
	require.Equal(t, skill.Type, ctx.Items[0].Type)
	require.Equal(t, "[skill style]", ctx.Items[0].Placeholder)

	var data skill.Data
	require.NoError(t, json.Unmarshal(ctx.Items[0].Data, &data))
	require.Equal(t, "style", data.Name)
	require.Equal(t, "manual", data.Mode)
	require.Equal(t, "技能正文", data.Content)
}

func TestParseDropsAlwaysSkillContent(t *testing.T) {
	raw := `{"items":[{
		"type": "skill",
		"data": {"name": "style", "mode": "always", "content": "不该保存的正文"}
	}]}`
	ctx, err := Parse(raw, "")
	require.NoError(t, err)
	require.Len(t, ctx.Items, 1)

	var data skill.Data
	require.NoError(t, json.Unmarshal(ctx.Items[0].Data, &data))
	require.Equal(t, "always", data.Mode)
	require.Empty(t, data.Content)
}

func TestParseRejectsInvalidInput(t *testing.T) {
	totalQuote := strings.Repeat("字", quote.MaxRunes)
	item := func(data string) string {
		return `{"type":"quote","data":` + data + `}`
	}
	payload := func(items ...string) string {
		return `{"items":[` + strings.Join(items, ",") + `]}`
	}
	tests := []struct {
		name    string
		raw     string
		content string
	}{
		{"broken-json", `{`, ""},
		{"unknown-type", `{"items":[{"type":"foo","data":{}}]}`, ""},
		{"empty-quote", payload(item(`{"path":"chapters/001.md","line_start":1,"line_end":1,"quote":"  "}`)), ""},
		{"bad-path", payload(item(`{"path":"","line_start":1,"line_end":1,"quote":"正文"}`)), ""},
		{"total-too-long", payload(
			item(`{"path":"chapters/001.md","line_start":1,"line_end":1,"quote":"`+totalQuote+`"}`),
			item(`{"path":"chapters/002.md","line_start":1,"line_end":1,"quote":"`+totalQuote+`"}`),
			item(`{"path":"chapters/003.md","line_start":1,"line_end":1,"quote":"`+totalQuote+`"}`),
		), ""},
		{"negative-offset", payload(`{"type":"quote","offset":-1,"data":{"path":"chapters/001.md","line_start":1,"line_end":1,"quote":"正文"}}`), ""},
		{"offset-out-of-range", payload(`{"type":"quote","offset":9,"data":{"path":"chapters/001.md","line_start":1,"line_end":1,"quote":"正文"}}`), "短文"},
		{"placeholder-mismatch", payload(`{"type":"quote","offset":0,"placeholder":"[引用#1]","data":{"path":"chapters/001.md","line_start":1,"line_end":1,"quote":"正文"}}`), "正文里没有占位"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			ctx, err := Parse(tt.raw, tt.content)
			require.Error(t, err)
			require.Nil(t, ctx)
		})
	}
}

func TestDecodeDefaultsMissingVersions(t *testing.T) {
	ctx, err := Decode(json.RawMessage(`{"items":[{"type":"quote","data":{"path":"chapters/001.md","line_start":1,"line_end":1,"quote":"正文"}}]}`))
	require.NoError(t, err)
	require.NotNil(t, ctx)
	require.Equal(t, SchemaVersion, ctx.V)
	require.Equal(t, RenderVersion, ctx.RenderV)

	ctx, err = Decode(nil)
	require.NoError(t, err)
	require.Nil(t, ctx)
}

func TestTitleSeed(t *testing.T) {
	require.Empty(t, (*Context)(nil).TitleSeed())

	ctx := &Context{Items: []Item{{
		Type: quote.Type,
		V:    quote.RenderVersion,
		Data: mustJSON(t, quote.Data{
			Path: "chapters/012.md", LineStart: 1, LineEnd: 1,
			Quote: "他慢慢地走过去，心里想了很多很多事，走廊尽头的灯闪了一下。",
		}),
	}}}
	seed := ctx.TitleSeed()
	require.NotEmpty(t, seed)
	require.LessOrEqual(t, utf8.RuneCountInString(seed), 50)
	require.Contains(t, seed, "他慢慢地走过去")
}

func mustJSON(t *testing.T, value any) json.RawMessage {
	t.Helper()
	data, err := json.Marshal(value)
	require.NoError(t, err)
	return data
}
