package platform

import (
	"path/filepath"
	"testing"
)

func TestResolveVectorDir(t *testing.T) {
	tests := []struct {
		name         string
		goos         string
		dataDir      string
		localAppData string
		xdgDataHome  string
		home         string
		want         string
	}{
		{
			name:         "windows localappdata",
			goos:         "windows",
			dataDir:      "C:/Goink",
			localAppData: "/localappdata",
			want:         filepath.Join("/localappdata", "goink-local", "a78233ea", "vectors"),
		},
		{
			name:    "windows fallback without localappdata",
			goos:    "windows",
			dataDir: "C:/Goink",
			want:    filepath.Join("C:/Goink", "vectors"),
		},
		{
			name:    "darwin application support",
			goos:    "darwin",
			dataDir: "/Users/u/Goink",
			home:    "/Users/u",
			want: filepath.Join(
				"/Users/u", "Library", "Application Support",
				"goink-local", "16329a60", "vectors",
			),
		},
		{
			name:    "darwin fallback without home",
			goos:    "darwin",
			dataDir: "/Users/u/Goink",
			want:    filepath.Join("/Users/u/Goink", "vectors"),
		},
		{
			name:        "linux xdg data home",
			goos:        "linux",
			dataDir:     "/home/u/Goink",
			xdgDataHome: "/xdg",
			home:        "/home/u",
			want:        filepath.Join("/xdg", "goink-local", "bc8d1ae7", "vectors"),
		},
		{
			name:        "linux relative xdg ignored",
			goos:        "linux",
			dataDir:     "/home/u/Goink",
			xdgDataHome: "relative",
			home:        "/home/u",
			want: filepath.Join(
				"/home/u", ".local", "share", "goink-local", "bc8d1ae7", "vectors",
			),
		},
		{
			name:    "linux default data home",
			goos:    "linux",
			dataDir: "/home/u/Goink",
			home:    "/home/u",
			want: filepath.Join(
				"/home/u", ".local", "share", "goink-local", "bc8d1ae7", "vectors",
			),
		},
		{
			name:    "linux fallback without home",
			goos:    "linux",
			dataDir: "/home/u/Goink",
			want:    filepath.Join("/home/u/Goink", "vectors"),
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := resolveVectorDir(tt.goos, tt.dataDir, tt.localAppData, tt.xdgDataHome, tt.home)
			if got != tt.want {
				t.Fatalf("resolveVectorDir() = %q, want %q", got, tt.want)
			}
		})
	}
}

func TestVectorDirHash(t *testing.T) {
	if got := vectorDirHash("windows", "C:/Goink"); len(got) != 8 {
		t.Fatalf("hash length = %d, want 8", len(got))
	}

	// Windows：大小写、反斜杠和正斜杠、末尾斜杠都不应产生不同目录。
	windowsHash := vectorDirHash("windows", "C:/Goink")
	for _, path := range []string{"c:/goink", `C:\Goink`, "C:/Goink/", "C:/foo/../Goink"} {
		if got := vectorDirHash("windows", path); got != windowsHash {
			t.Errorf("windows hash(%q) = %q, want %q", path, got, windowsHash)
		}
	}

	// Linux：大小写敏感，不同路径必须得到不同哈希。
	if vectorDirHash("linux", "/home/u/Goink") == vectorDirHash("linux", "/home/u/goink") {
		t.Fatal("linux hash should be case-sensitive")
	}
}
