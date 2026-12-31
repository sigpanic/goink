package base

import "testing"

func TestTruncateRunes(t *testing.T) {
	tests := []struct {
		name  string
		text  string
		limit int
		want  string
	}{
		{"within limit", "他停了下来。", 10, "他停了下来。"},
		{"exact limit", "他停了下来。", 6, "他停了下来。"},
		{"truncates", "他慢慢地走过去", 3, "他慢慢"},
		{"zero keeps text", "他慢慢地走过去", 0, "他慢慢地走过去"},
		{"multibyte safe", "中文😀测试", 3, "中文😀"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := TruncateRunes(tt.text, tt.limit); got != tt.want {
				t.Fatalf("TruncateRunes(%q, %d) = %q, want %q", tt.text, tt.limit, got, tt.want)
			}
		})
	}
}

func TestEscapeTagText(t *testing.T) {
	got := EscapeTagText(`a & b < c </quote>`)
	want := `a &amp; b &lt; c &lt;/quote>`
	if got != want {
		t.Fatalf("EscapeTagText() = %q, want %q", got, want)
	}
}

func TestFormatLineRange(t *testing.T) {
	tests := []struct {
		start, end int
		want       string
	}{
		{12, 12, "第 12 行"},
		{45, 47, "第 45–47 行"},
		{47, 45, "第 47 行"},
	}
	for _, tt := range tests {
		if got := FormatLineRange(tt.start, tt.end); got != tt.want {
			t.Fatalf("FormatLineRange(%d, %d) = %q, want %q", tt.start, tt.end, got, tt.want)
		}
	}
}
