package thanks

import (
	"testing"
	"time"
)

func TestParseValid(t *testing.T) {
	data := `{"sponsors":[
		{"name":"alice","url":"https://github.com/alice","date":"2026-01-02"},
		{"anonymous":true,"date":"2026-02-03"},
		{"name":"bob","date":"2026-03-04","message":"keep going"}
	]}`
	got, err := Parse([]byte(data))
	if err != nil {
		t.Fatalf("Parse() error = %v", err)
	}
	if len(got) != 3 {
		t.Fatalf("len(sponsors) = %d, want 3", len(got))
	}
	if got[0].Name != "alice" || got[0].URL != "https://github.com/alice" {
		t.Errorf("sponsor[0] = %+v, want alice with github url", got[0])
	}
	if !got[1].Anonymous || got[1].Date != "2026-02-03" {
		t.Errorf("sponsor[1] = %+v, want anonymous at 2026-02-03", got[1])
	}
	// 未知字段应被忽略，保证旧客户端可以读取新格式。
	if got[2].Name != "bob" || got[2].URL != "" {
		t.Errorf("sponsor[2] = %+v, want bob without url", got[2])
	}
}

func TestParseVersion(t *testing.T) {
	sponsors := `"sponsors":[{"name":"alice","date":"2026-01-02"}]`
	cases := []struct {
		name    string
		body    string
		wantErr bool
	}{
		{"omitted means v1", `{` + sponsors + `}`, false},
		{"current version", `{"version":1,` + sponsors + `}`, false},
		{"future version", `{"version":2,` + sponsors + `}`, true},
		{"negative version", `{"version":-1,` + sponsors + `}`, true},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if _, err := Parse([]byte(tc.body)); (err != nil) != tc.wantErr {
				t.Fatalf("Parse() error = %v, wantErr = %v", err, tc.wantErr)
			}
		})
	}
}

func TestParseRejectsInvalid(t *testing.T) {
	cases := []struct {
		name string
		body string
	}{
		{"malformed json", `{"sponsors":[`},
		{"empty list", `{"sponsors":[]}`},
		{"missing date", `{"sponsors":[{"name":"alice"}]}`},
		{"invalid date", `{"sponsors":[{"name":"alice","date":"2026-13-01"}]}`},
		{"missing name", `{"sponsors":[{"date":"2026-01-02"}]}`},
		{"anonymous with name", `{"sponsors":[{"anonymous":true,"name":"alice","date":"2026-01-02"}]}`},
		{"anonymous with url", `{"sponsors":[{"anonymous":true,"url":"https://github.com/alice","date":"2026-01-02"}]}`},
		{"unsupported url scheme", `{"sponsors":[{"name":"alice","url":"ftp://example.com","date":"2026-01-02"}]}`},
		{"relative url", `{"sponsors":[{"name":"alice","url":"/alice","date":"2026-01-02"}]}`},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if _, err := Parse([]byte(tc.body)); err == nil {
				t.Fatalf("Parse() error = nil, want error for %s", tc.body)
			}
		})
	}
}

func TestBundledSponsorsParse(t *testing.T) {
	sponsors, err := bundledSponsors()
	if err != nil {
		t.Fatalf("bundledSponsors() error = %v", err)
	}
	if len(sponsors) == 0 {
		t.Fatal("bundled sponsor list is empty")
	}
	for _, s := range sponsors {
		if _, err := time.Parse(time.DateOnly, s.Date); err != nil {
			t.Errorf("bundled sponsor %+v has invalid date", s)
		}
	}
}

func TestBundledSponsorsReturnsCopy(t *testing.T) {
	first, err := bundledSponsors()
	if err != nil {
		t.Fatalf("bundledSponsors() error = %v", err)
	}
	first[0].Name = "mutated"

	second, err := bundledSponsors()
	if err != nil {
		t.Fatalf("bundledSponsors() error = %v", err)
	}
	if second[0].Name == "mutated" {
		t.Fatal("bundledSponsors() returned shared storage, want a copy")
	}
}
