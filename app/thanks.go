package app

import "github.com/sigpanic/goink/internal/thanks"

// GetThanksSponsors 返回赞赏名单。
//
// forceRefresh=false 时优先使用进程内缓存（1h TTL），前端"刷新"按钮传 true 强制拉取。
// 网络失败不视为错误：服务会依次降级到缓存与编译内置快照，降级原因通过
// Result.Source / WarningCode（应用层统一错误码）告知前端，由界面决定展示哪种提示。
func (a *App) GetThanksSponsors(forceRefresh bool) (*thanks.Result, error) {
	result, err := a.thanks.List(a.ctx, forceRefresh)
	if err != nil {
		return nil, err
	}
	return &result, nil
}
