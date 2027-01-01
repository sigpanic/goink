package quote

import (
	"encoding/json"
	"log/slog"
)

// MaxInjectRunes 限制注入模型的引用长度；存储仍保留完整快照供前端展开。
const MaxInjectRunes = 2000

// Render 按版本分派到冻结的渲染器。未知版本回退到当前最新版本并记录告警，
// 避免旧数据因版本号异常导致整条消息渲染失败。
func (Codec) Render(version int, raw json.RawMessage) (string, error) {
	switch version {
	case 1:
		return renderV1(raw)
	default:
		slog.Warn("quote: 未知的渲染版本，回退到最新版本", "version", version)
		return renderV1(raw)
	}
}
