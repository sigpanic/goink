package skill

import (
	"encoding/json"
	"log/slog"
)

// Render 按版本分派到冻结的渲染器。未知版本回退到当前最新版本并记录告警。
func (Codec) Render(version int, raw json.RawMessage) (string, error) {
	switch version {
	case 1:
		return renderV1(raw)
	default:
		slog.Warn("skill: 未知的渲染版本，回退到最新版本", "version", version)
		return renderV1(raw)
	}
}
