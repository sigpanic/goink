// Package thanks 提供赞赏名单的解析与远程加载能力。
//
// 名单唯一真源是 internal/thanks/thanks.json：仓库根目录的 THANKS.md 由
// scripts/thanks 生成，应用运行时通过 GitHub Contents API 拉取同一份 JSON；
// 网络不可用时依次退回进程内缓存和编译期内置快照。
package thanks

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"time"
)

// Sponsor 是名单中的一位赞赏者。匿名条目只有 Date，Anonymous 为 true。
type Sponsor struct {
	Name      string `json:"name,omitempty"`
	URL       string `json:"url,omitempty"`
	Date      string `json:"date"`
	Anonymous bool   `json:"anonymous,omitempty"`
}

// CurrentVersion 是当前客户端支持的名单格式版本。
//
// 名单由 master 实时下发，老版本应用会长期在线，因此格式约定为只做增量扩展
// （新增字段必须可选）；只有发生不兼容变更时才提升版本号，届时旧客户端会拒绝
// 解析并退回内置快照，而不是错误地展示新格式。
const CurrentVersion = 1

// Document 是 thanks.json 的顶层结构。
// 未知字段会被忽略，为后续扩展（如留言、金额）保留向前兼容空间。
type Document struct {
	// Version 是名单格式版本，缺省（0）视为 v1，兼容加版本号之前的数据。
	Version  int       `json:"version,omitempty"`
	Sponsors []Sponsor `json:"sponsors"`
}

// Parse 解析并校验名单 JSON。
//
// 校验规则：版本不高于 CurrentVersion（缺省视为 v1）；名单非空；每条必须有合法的
// YYYY-MM-DD 日期；匿名条目不允许携带 name/url；实名条目必须有 name，url 可省略
// （省略时界面不渲染链接），填写则必须是 http(s) 链接。数组顺序即展示顺序
// （按赞赏时间升序），倒序由前端按需处理。
func Parse(data []byte) ([]Sponsor, error) {
	var doc Document
	if err := json.Unmarshal(data, &doc); err != nil {
		return nil, fmt.Errorf("thanks: 解析名单 JSON 失败: %w", err)
	}
	if doc.Version < 0 || doc.Version > CurrentVersion {
		return nil, fmt.Errorf("thanks: 名单格式版本 %d 不受支持（当前为 %d）", doc.Version, CurrentVersion)
	}
	if len(doc.Sponsors) == 0 {
		return nil, errors.New("thanks: 名单为空")
	}
	for i, s := range doc.Sponsors {
		pos := i + 1
		if _, err := time.Parse(time.DateOnly, s.Date); err != nil {
			return nil, fmt.Errorf("thanks: 第 %d 条日期无效: %q", pos, s.Date)
		}
		if s.Anonymous {
			if s.Name != "" || s.URL != "" {
				return nil, fmt.Errorf("thanks: 第 %d 条为匿名，不应填写 name/url", pos)
			}
			continue
		}
		if s.Name == "" {
			return nil, fmt.Errorf("thanks: 第 %d 条缺少 name", pos)
		}
		if s.URL == "" {
			continue
		}
		u, err := url.Parse(s.URL)
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
			return nil, fmt.Errorf("thanks: 第 %d 条 url 无效: %q", pos, s.URL)
		}
	}
	return doc.Sponsors, nil
}
