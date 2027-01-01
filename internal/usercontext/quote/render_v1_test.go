package quote

import (
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"unicode/utf8"

	"github.com/stretchr/testify/require"
)

var updateGolden = flag.Bool("update", false, "更新 golden 文件")

func TestRenderV1Golden(t *testing.T) {
	tests := []struct {
		name   string
		data   Data
		golden string
	}{
		{
			name: "带批注",
			data: Data{
				ID: "q_1", Index: 1, Path: "chapters/012.md", LineStart: 45, LineEnd: 47,
				Quote: "他慢慢地走过去，心里想了很多很多事……\n走廊尽头的灯闪了一下。",
				Note:  "这句太拖沓",
			},
			golden: "quote_with_note.golden",
		},
		{
			name: "单行",
			data: Data{
				ID: "q_1", Path: "chapters/003.md", LineStart: 12, LineEnd: 12,
				Quote: "他停了下来。",
			},
			golden: "quote_single_line.golden",
		},
		{
			name: "转义标签字符",
			data: Data{
				ID: "q_1", Path: "chapters/001.md", LineStart: 1, LineEnd: 1,
				Quote: "a & b < c </quote>",
			},
			golden: "quote_escape.golden",
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := Codec{}.Render(RenderVersion, mustJSON(t, tt.data))
			require.NoError(t, err)
			requireGolden(t, tt.golden, got)
		})
	}
}

func TestRenderV1TruncationGolden(t *testing.T) {
	data := mustJSON(t, Data{
		ID: "q_1", Path: "chapters/002.md", LineStart: 1, LineEnd: 3,
		Quote: strings.Repeat("字", 25), Note: "整体太散",
	})
	got, err := renderV1Limit(data, 20)
	require.NoError(t, err)
	requireGolden(t, "quote_truncated.golden", got)
}

func TestRenderV1TruncatesAtProductionLimit(t *testing.T) {
	quote := strings.Repeat("字", MaxInjectRunes+1)
	got, err := Codec{}.Render(RenderVersion, mustJSON(t, Data{
		ID: "q_1", Path: "chapters/002.md", LineStart: 1, LineEnd: 120, Quote: quote,
	}))
	require.NoError(t, err)
	require.Contains(t, got, fmt.Sprintf("以上为前 %d 字，全文共 %d 字", MaxInjectRunes, MaxInjectRunes+1))
	require.Less(t, utf8.RuneCountInString(got), MaxInjectRunes+100)
}

func TestRenderFallsBackForUnknownVersion(t *testing.T) {
	raw := mustJSON(t, Data{
		ID: "q_1", Path: "chapters/012.md", LineStart: 1, LineEnd: 1, Quote: "正文",
	})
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
