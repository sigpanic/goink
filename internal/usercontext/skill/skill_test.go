package skill

import (
	"encoding/json"
	"flag"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"unicode/utf8"

	"github.com/stretchr/testify/require"
)

var updateGolden = flag.Bool("update", false, "更新 golden 文件")

func TestNewDataNormalizes(t *testing.T) {
	data, err := NewData(" style ", "manual", "  正文  ")
	require.NoError(t, err)
	require.Equal(t, "style", data.Name)
	require.Equal(t, "manual", data.Mode)
	// 正文按原文保存，frontmatter 由渲染器决定去留，解析阶段不改写内容。
	require.Equal(t, "  正文  ", data.Content)

	fallback, err := NewData("style", "unknown", "正文")
	require.NoError(t, err)
	require.Equal(t, "auto", fallback.Mode)

	_, err = NewData("  ", "auto", "正文")
	require.Error(t, err)
}

func TestNewDataTruncatesLongContent(t *testing.T) {
	content := strings.Repeat("字", MaxRunes+5)
	data, err := NewData("style", "auto", content)
	require.NoError(t, err)
	require.Contains(t, data.Content, "技能内容过长")
	require.LessOrEqual(t, utf8.RuneCountInString(data.Content), MaxRunes+100)
}

func TestCodecParseAcceptsClientInput(t *testing.T) {
	item, size, err := Codec{}.Parse(0, json.RawMessage(
		`{"name":" style ","mode":"manual","path":" ~/.goink/skills/style.md ","content":"技能正文"}`))
	require.NoError(t, err)
	require.Equal(t, Type, item.Type)
	require.Equal(t, RenderVersion, item.V)

	var data Data
	require.NoError(t, json.Unmarshal(item.Data, &data))
	require.Equal(t, "style", data.Name)
	require.Equal(t, "manual", data.Mode)
	require.Equal(t, "~/.goink/skills/style.md", data.Path)
	require.Equal(t, "技能正文", data.Content)
	require.Equal(t, utf8.RuneCountInString("技能正文"), size)
}

// 快照必须保留原文：manual 和 auto 都不剥 frontmatter，否则历史消息无法还原技能文件内容。
func TestCodecParseKeepsRawContent(t *testing.T) {
	rawBody := "---\nname: style\nmode: manual\n---\n\n正文第一段"
	for _, mode := range []string{"manual", "auto"} {
		item, _, err := Codec{}.Parse(0, json.RawMessage(
			`{"name":"style","mode":"`+mode+`","content":`+string(mustJSON(t, rawBody))+`}`))
		require.NoError(t, err)

		var data Data
		require.NoError(t, json.Unmarshal(item.Data, &data))
		require.Equal(t, rawBody, data.Content)
	}
}

func TestCodecParseDropsAlwaysContent(t *testing.T) {
	item, size, err := Codec{}.Parse(0, json.RawMessage(`{"name":"style","mode":"always","content":"不该保存的正文"}`))
	require.NoError(t, err)
	require.Equal(t, 0, size)

	var data Data
	require.NoError(t, json.Unmarshal(item.Data, &data))
	require.Empty(t, data.Content)
}

func TestCodecParseRejectsInvalidInput(t *testing.T) {
	for _, raw := range []string{
		`{`,
		`{"name":"  ","mode":"auto","content":"x"}`,
		// 路径白名单之外的来源一律拒绝，避免注入文案把模型引向任意文件。
		`{"name":"style","mode":"auto","path":"chapters/001.md","content":"x"}`,
		`{"name":"style","mode":"auto","path":"skills/../chapters/001.md","content":"x"}`,
		`{"name":"style","mode":"auto","path":"~/.goink/skills/style.txt","content":"x"}`,
		`{"name":"style","mode":"auto","path":"skills/style.md\nx","content":"x"}`,
	} {
		_, _, err := Codec{}.Parse(0, json.RawMessage(raw))
		require.Error(t, err)
	}
}

func TestRenderV1Golden(t *testing.T) {
	tests := []struct {
		name   string
		data   Data
		golden string
	}{
		{"always", Data{Name: "style", Mode: "always", Path: "~/.goink/skills/style.md"}, "skill_mode_always.golden"},
		{"manual", Data{Name: "style", Mode: "manual", Path: "~/.goink/skills/style.md", Content: "正文内容"}, "skill_mode_manual.golden"},
		{"auto", Data{Name: "style", Mode: "auto", Path: "skills/style.md", Content: "正文内容"}, "skill_mode_auto.golden"},
		{"no-path", Data{Name: "style", Mode: "auto", Content: "正文内容"}, "skill_no_path.golden"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := Codec{}.Render(RenderVersion, mustJSON(t, tt.data))
			require.NoError(t, err)
			requireGolden(t, tt.golden, got)
		})
	}
}

func TestRenderFallsBackForUnknownVersion(t *testing.T) {
	raw := mustJSON(t, Data{Name: "style", Mode: "manual", Content: "正文"})
	want, err := Codec{}.Render(RenderVersion, raw)
	require.NoError(t, err)
	got, err := Codec{}.Render(99, raw)
	require.NoError(t, err)
	require.Equal(t, want, got)
}

func TestRenderRejectsBrokenData(t *testing.T) {
	_, err := Codec{}.Render(RenderVersion, json.RawMessage(`"broken"`))
	require.Error(t, err)
}

func mustJSON(t *testing.T, value any) json.RawMessage {
	t.Helper()
	data, err := json.Marshal(value)
	require.NoError(t, err)
	return data
}

func requireGolden(t *testing.T, name, got string) {
	t.Helper()
	path := filepath.Join("testdata", name)
	if *updateGolden {
		require.NoError(t, os.MkdirAll("testdata", 0o755))
		require.NoError(t, os.WriteFile(path, []byte(got), 0o644))
		return
	}
	want, err := os.ReadFile(path)
	require.NoError(t, err)
	require.Equal(t, string(want), got, "golden 不匹配: %s", name)
}
