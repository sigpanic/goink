package usercontext

import (
	"encoding/json"
	"strings"
	"testing"
	"unicode/utf8"

	"github.com/sigpanic/goink/internal/usercontext/quote"
	"github.com/stretchr/testify/require"
)

func TestParseEmpty(t *testing.T) {
	for _, raw := range []string{"", "   ", `{"items":[]}`} {
		ctx, err := Parse(raw)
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
			"data": {
				"path": " chapters/012.md ",
				"line_start": 45,
				"line_end": 47,
				"quote": "  他慢慢地走过去……  ",
				"note": " 这句太拖沓 "
			}
		}]
	}`
	ctx, err := Parse(raw)
	require.NoError(t, err)
	require.NotNil(t, ctx)
	require.Equal(t, SchemaVersion, ctx.V)
	require.Equal(t, RenderVersion, ctx.RenderV)
	require.Len(t, ctx.Items, 1)
	require.Equal(t, quote.Type, ctx.Items[0].Type)
	require.Equal(t, quote.RenderVersion, ctx.Items[0].V)

	var data quote.Data
	require.NoError(t, json.Unmarshal(ctx.Items[0].Data, &data))
	require.Equal(t, "q_1", data.ID)
	require.Equal(t, "chapters/012.md", data.Path)
	require.Equal(t, "他慢慢地走过去……", data.Quote)
	require.Equal(t, "这句太拖沓", data.Note)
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
		name string
		raw  string
	}{
		{"broken-json", `{`},
		{"unknown-type", `{"items":[{"type":"skill","data":{}}]}`},
		{"empty-quote", payload(item(`{"path":"chapters/001.md","line_start":1,"line_end":1,"quote":"  "}`))},
		{"bad-path", payload(item(`{"path":"","line_start":1,"line_end":1,"quote":"正文"}`))},
		{"total-too-long", payload(
			item(`{"path":"chapters/001.md","line_start":1,"line_end":1,"quote":"`+totalQuote+`"}`),
			item(`{"path":"chapters/002.md","line_start":1,"line_end":1,"quote":"`+totalQuote+`"}`),
			item(`{"path":"chapters/003.md","line_start":1,"line_end":1,"quote":"`+totalQuote+`"}`),
		)},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			ctx, err := Parse(tt.raw)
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
