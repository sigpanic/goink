package thanks

import (
	"context"
	_ "embed"
	"errors"
	"fmt"
	"log/slog"
	"slices"
	"sync"
	"time"

	"github.com/sigpanic/goink/internal/apperr"
	"github.com/sigpanic/goink/internal/githubapi"
)

const (
	// 远程名单位置：与内置快照同一个文件，发布到 master 后即可被客户端拉到。
	remoteOwner  = "sigpanic"
	remoteRepo   = "goink"
	remoteBranch = "master"
	remotePath   = "internal/thanks/thanks.json"

	cacheTTL = time.Hour
)

// 名单来源，前端据此区分实时数据、进程内缓存与内置快照。
const (
	SourceLive    = "live"
	SourceCache   = "cache"
	SourceBundled = "bundled"
)

// Result 是名单查询结果。
//
// 网络失败不返回 error：服务会依次退回内存缓存与编译内置快照，并通过 Source、
// WarningCode 告知前端当前是降级数据。WarningCode 使用应用层统一错误码
// （如 githubapi.network），前端复用 err_code 的分类与文案。
// 只有内置快照也损坏时才返回 error。
type Result struct {
	Sponsors    []Sponsor   `json:"sponsors"`
	Source      string      `json:"source"`
	WarningCode apperr.Code `json:"warningCode,omitempty"`
}

// rawContentFetcher 抽象 GitHub Contents API 的 raw 内容拉取能力。
// *githubapi.Client 自动满足该接口，测试时可注入 mock 实现以隔离 HTTP 层。
type rawContentFetcher interface {
	GetRawContent(ctx context.Context, owner, repo, branch, path string) ([]byte, *githubapi.RateLimit, error)
}

// Service 拉取、校验并缓存远程赞赏名单。
//
// 缓存为进程内内存缓存（1h TTL），重启后失效；缓存只保存成功拉取的远程数据，
// 内置快照不写入缓存，避免把旧构建数据误当成远程最新名单。
type Service struct {
	client rawContentFetcher
	logger *slog.Logger

	// cacheMu 保护 cache/cacheAt；网络请求期间不持锁。
	cacheMu sync.RWMutex
	cache   []Sponsor
	cacheAt time.Time
}

// NewService 创建生产环境使用的 Service。
func NewService(logger *slog.Logger) *Service {
	return newServiceWithClient(githubapi.NewClient(), logger)
}

// newServiceWithClient 允许测试注入 mock fetcher。
func newServiceWithClient(client rawContentFetcher, logger *slog.Logger) *Service {
	if logger == nil {
		logger = slog.Default()
	}
	return &Service{client: client, logger: logger}
}

// List 返回赞赏名单。
//
// forceRefresh=false 时优先使用未过期的缓存；forceRefresh=true 跳过缓存直接拉取，
// 供前端"刷新"按钮使用。拉取或解析失败时：有过缓存用缓存（无论是否过期），
// 否则用内置快照，并在返回值的 WarningCode 中带上统一错误码（githubapi.network、
// githubapi.rate_limited、internal 等）。
func (s *Service) List(ctx context.Context, forceRefresh bool) (Result, error) {
	if !forceRefresh {
		if sponsors, ok := s.cached(cacheTTL); ok {
			return Result{Sponsors: sponsors, Source: SourceCache}, nil
		}
	}

	sponsors, err := s.fetch(ctx)
	if err == nil {
		s.store(sponsors)
		return Result{Sponsors: sponsors, Source: SourceLive}, nil
	}

	warning := apperr.CodeFromError(err)
	s.logger.Warn("thanks: 拉取赞赏名单失败", "err", err, "code", warning)

	if sponsors, ok := s.cached(0); ok {
		return Result{Sponsors: sponsors, Source: SourceCache, WarningCode: warning}, nil
	}

	bundled, bundleErr := bundledSponsors()
	if bundleErr != nil {
		return Result{}, fmt.Errorf("thanks: 远程与内置名单均不可用: %w", errors.Join(err, bundleErr))
	}
	return Result{Sponsors: bundled, Source: SourceBundled, WarningCode: warning}, nil
}

// fetch 拉取并解析远程名单。
func (s *Service) fetch(ctx context.Context) ([]Sponsor, error) {
	body, _, err := s.client.GetRawContent(ctx, remoteOwner, remoteRepo, remoteBranch, remotePath)
	if err != nil {
		return nil, err
	}
	return Parse(body)
}

// cached 返回缓存副本。maxAge 为 0 表示不限制缓存年龄。
func (s *Service) cached(maxAge time.Duration) ([]Sponsor, bool) {
	s.cacheMu.RLock()
	defer s.cacheMu.RUnlock()
	if s.cache == nil {
		return nil, false
	}
	if maxAge > 0 && time.Since(s.cacheAt) > maxAge {
		return nil, false
	}
	return slices.Clone(s.cache), true
}

// store 写入远程拉取结果，保存副本避免调用方修改影响缓存。
func (s *Service) store(sponsors []Sponsor) {
	s.cacheMu.Lock()
	defer s.cacheMu.Unlock()
	s.cache = slices.Clone(sponsors)
	s.cacheAt = time.Now()
}

// bundledJSON 是构建时的名单快照，保证离线时页面仍有内容。
//
//go:embed thanks.json
var bundledJSON []byte

var (
	bundledOnce sync.Once
	bundledList []Sponsor
	bundledErr  error
)

// bundledSponsors 返回内置快照的副本，只在首次调用时解析。
func bundledSponsors() ([]Sponsor, error) {
	bundledOnce.Do(func() {
		bundledList, bundledErr = Parse(bundledJSON)
	})
	return slices.Clone(bundledList), bundledErr
}
