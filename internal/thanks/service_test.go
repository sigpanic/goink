package thanks

import (
	"context"
	"io"
	"log/slog"
	"testing"
	"time"

	"github.com/sigpanic/goink/internal/apperr"
	"github.com/sigpanic/goink/internal/githubapi"
)

const validListJSON = `{"sponsors":[
	{"name":"alice","url":"https://github.com/alice","date":"2026-01-02"},
	{"anonymous":true,"date":"2026-02-03"}
]}`

type stubFetcher struct {
	body  []byte
	err   error
	calls int
}

func (s *stubFetcher) GetRawContent(context.Context, string, string, string, string) ([]byte, *githubapi.RateLimit, error) {
	s.calls++
	return s.body, nil, s.err
}

func newTestService(f *stubFetcher) *Service {
	return newServiceWithClient(f, slog.New(slog.NewTextHandler(io.Discard, nil)))
}

func TestListLiveThenCached(t *testing.T) {
	f := &stubFetcher{body: []byte(validListJSON)}
	s := newTestService(f)
	ctx := context.Background()

	first, err := s.List(ctx, false)
	if err != nil {
		t.Fatalf("List() error = %v", err)
	}
	if first.Source != SourceLive {
		t.Errorf("source = %q, want %q", first.Source, SourceLive)
	}
	if len(first.Sponsors) != 2 {
		t.Errorf("len(sponsors) = %d, want 2", len(first.Sponsors))
	}

	second, err := s.List(ctx, false)
	if err != nil {
		t.Fatalf("List() error = %v", err)
	}
	if second.Source != SourceCache {
		t.Errorf("source = %q, want %q", second.Source, SourceCache)
	}
	if f.calls != 1 {
		t.Errorf("fetch calls = %d, want 1", f.calls)
	}
}

func TestListForceRefreshBypassesCache(t *testing.T) {
	f := &stubFetcher{body: []byte(validListJSON)}
	s := newTestService(f)
	ctx := context.Background()

	if _, err := s.List(ctx, true); err != nil {
		t.Fatalf("List() error = %v", err)
	}
	second, err := s.List(ctx, true)
	if err != nil {
		t.Fatalf("List() error = %v", err)
	}
	if second.Source != SourceLive {
		t.Errorf("source = %q, want %q", second.Source, SourceLive)
	}
	if f.calls != 2 {
		t.Errorf("fetch calls = %d, want 2", f.calls)
	}
}

func TestListCacheExpires(t *testing.T) {
	f := &stubFetcher{body: []byte(validListJSON)}
	s := newTestService(f)
	ctx := context.Background()

	if _, err := s.List(ctx, false); err != nil {
		t.Fatalf("List() error = %v", err)
	}
	s.cacheMu.Lock()
	s.cacheAt = time.Now().Add(-2 * cacheTTL)
	s.cacheMu.Unlock()

	second, err := s.List(ctx, false)
	if err != nil {
		t.Fatalf("List() error = %v", err)
	}
	if second.Source != SourceLive {
		t.Errorf("source = %q, want %q after expiry", second.Source, SourceLive)
	}
	if f.calls != 2 {
		t.Errorf("fetch calls = %d, want 2", f.calls)
	}
}

func TestListFallsBackToCacheWithWarning(t *testing.T) {
	f := &stubFetcher{body: []byte(validListJSON)}
	s := newTestService(f)
	ctx := context.Background()

	if _, err := s.List(ctx, false); err != nil {
		t.Fatalf("List() error = %v", err)
	}

	f.err = &githubapi.Error{Kind: githubapi.KindNetwork, Message: "boom"}
	got, err := s.List(ctx, true)
	if err != nil {
		t.Fatalf("List() error = %v", err)
	}
	if got.Source != SourceCache {
		t.Errorf("source = %q, want %q", got.Source, SourceCache)
	}
	if got.WarningCode != githubapi.CodeNetwork {
		t.Errorf("warningCode = %q, want %q", got.WarningCode, githubapi.CodeNetwork)
	}
	if len(got.Sponsors) != 2 {
		t.Errorf("len(sponsors) = %d, want cached 2", len(got.Sponsors))
	}
}

func TestListFallsBackToBundledWithoutCache(t *testing.T) {
	f := &stubFetcher{err: &githubapi.Error{Kind: githubapi.KindRateLimited, Message: "limited"}}
	s := newTestService(f)

	got, err := s.List(context.Background(), false)
	if err != nil {
		t.Fatalf("List() error = %v", err)
	}
	if got.Source != SourceBundled {
		t.Errorf("source = %q, want %q", got.Source, SourceBundled)
	}
	if got.WarningCode != githubapi.CodeRateLimited {
		t.Errorf("warningCode = %q, want %q", got.WarningCode, githubapi.CodeRateLimited)
	}
	if len(got.Sponsors) == 0 {
		t.Error("bundled fallback returned empty list")
	}
}

func TestListInvalidRemoteFallsBackToBundled(t *testing.T) {
	f := &stubFetcher{body: []byte(`{"sponsors":[]}`)}
	s := newTestService(f)

	got, err := s.List(context.Background(), false)
	if err != nil {
		t.Fatalf("List() error = %v", err)
	}
	if got.Source != SourceBundled {
		t.Errorf("source = %q, want %q", got.Source, SourceBundled)
	}
	if got.WarningCode != apperr.CodeInternal {
		t.Errorf("warningCode = %q, want %q", got.WarningCode, apperr.CodeInternal)
	}
}

func TestListDoesNotCacheBundledData(t *testing.T) {
	f := &stubFetcher{err: &githubapi.Error{Kind: githubapi.KindNetwork, Message: "boom"}}
	s := newTestService(f)
	ctx := context.Background()

	if _, err := s.List(ctx, false); err != nil {
		t.Fatalf("List() error = %v", err)
	}

	// 网络恢复后应重新拉取，而不是把内置快照当作缓存返回。
	f.err = nil
	f.body = []byte(validListJSON)
	got, err := s.List(ctx, false)
	if err != nil {
		t.Fatalf("List() error = %v", err)
	}
	if got.Source != SourceLive {
		t.Errorf("source = %q, want %q after recovery", got.Source, SourceLive)
	}
	if f.calls != 2 {
		t.Errorf("fetch calls = %d, want 2", f.calls)
	}
}
