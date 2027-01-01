package quote

import (
	"encoding/json"
	"strings"
	"testing"
	"unicode/utf8"

	"github.com/stretchr/testify/require"
)

func TestCodecParseCanonicalizes(t *testing.T) {
	item, size, err := Codec{}.Parse(0, json.RawMessage(`{
		"path": " chapters/012.md ",
		"line_start": 45,
		"line_end": 47,
		"quote": "  他慢慢地走过去……  ",
		"note": " 这句太拖沓 "
	}`))
	require.NoError(t, err)
	require.Equal(t, Type, item.Type)
	require.Equal(t, RenderVersion, item.V)

	var data Data
	require.NoError(t, json.Unmarshal(item.Data, &data))
	require.Equal(t, "q_1", data.ID)
	require.Equal(t, 1, data.Index)
	require.Equal(t, "chapters/012.md", data.Path)
	require.Equal(t, "他慢慢地走过去……", data.Quote)
	require.Equal(t, "这句太拖沓", data.Note)
	require.Equal(t, 45, data.LineStart)
	require.Equal(t, 47, data.LineEnd)
	require.Equal(t, utf8.RuneCountInString(data.Quote)+utf8.RuneCountInString(data.Note), size)
}

func TestCodecParseKeepsProvidedID(t *testing.T) {
	item, _, err := Codec{}.Parse(3, json.RawMessage(`{
		"id": "q_custom",
		"path": "chapters/001.md",
		"line_start": 1,
		"line_end": 1,
		"quote": "正文"
	}`))
	require.NoError(t, err)
	var data Data
	require.NoError(t, json.Unmarshal(item.Data, &data))
	require.Equal(t, "q_custom", data.ID)
}

func TestCodecParseRejectsInvalidInput(t *testing.T) {
	longQuote := strings.Repeat("字", MaxRunes+1)
	tests := []struct {
		name string
		raw  string
	}{
		{"broken-json", `{`},
		{"empty-quote", `{"path":"chapters/001.md","line_start":1,"line_end":1,"quote":"  "}`},
		{"empty-path", `{"path":"","line_start":1,"line_end":1,"quote":"正文"}`},
		{"path-newline", `{"path":"chapters/001.md\nx","line_start":1,"line_end":1,"quote":"正文"}`},
		{"bad-line", `{"path":"chapters/001.md","line_start":0,"line_end":1,"quote":"正文"}`},
		{"reversed-line", `{"path":"chapters/001.md","line_start":9,"line_end":3,"quote":"正文"}`},
		{"quote-too-long", `{"path":"chapters/001.md","line_start":1,"line_end":1,"quote":"` + longQuote + `"}`},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, _, err := Codec{}.Parse(0, json.RawMessage(tt.raw))
			require.Error(t, err)
		})
	}
}

func TestCodecTitleSeed(t *testing.T) {
	raw := mustJSON(t, Data{
		Path: "chapters/012.md", LineStart: 1, LineEnd: 1,
		Quote: "他慢慢地走过去，心里想了很多很多事，走廊尽头的灯闪了一下。",
	})
	seed := Codec{}.TitleSeed(raw, 10)
	require.Equal(t, "他慢慢地走过去，心里", seed)
	require.LessOrEqual(t, utf8.RuneCountInString(seed), 10)
	require.Empty(t, Codec{}.TitleSeed(json.RawMessage(`"broken"`), 10))
}

func mustJSON(t *testing.T, value any) json.RawMessage {
	t.Helper()
	data, err := json.Marshal(value)
	require.NoError(t, err)
	return data
}
