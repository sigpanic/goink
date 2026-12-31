package app

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	wails "github.com/wailsapp/wails/v2/pkg/runtime"

	"github.com/sigpanic/goink/internal/activity"
	"github.com/sigpanic/goink/internal/agent"
	"github.com/sigpanic/goink/internal/agentcfg"
	"github.com/sigpanic/goink/internal/attachment"
	"github.com/sigpanic/goink/internal/chat"
	"github.com/sigpanic/goink/internal/config"
	"github.com/sigpanic/goink/internal/git"
	"github.com/sigpanic/goink/internal/llm"
	"github.com/sigpanic/goink/internal/llm/adapter"
	"github.com/sigpanic/goink/internal/rollback"
	"github.com/sigpanic/goink/internal/session"
	"github.com/sigpanic/goink/internal/usercontext"
)

// ChatInput 是一次对话请求的入参。
type ChatInput struct {
	SessionID      string             `json:"session_id"` // 空=新建会话
	NovelID        int64              `json:"novel_id"`
	Message        string             `json:"message"`
	Images         []attachment.Ref   `json:"images,omitempty"`
	Context        string             `json:"context,omitempty"` // 结构化上下文 JSON：引用等
	ModelSelection llm.ModelSelection `json:"model_selection"`
}

// ChatResult 是一次对话请求的返回值。
type ChatResult struct {
	SessionID string `json:"session_id"`
	TurnID    int    `json:"turn_id"`
	FinalText string `json:"final_text"`
}

// Chat 是对话入口。Wails 绑定，前端调用后同步执行，期间通过 EventsEmit 推流。
func (a *App) Chat(input ChatInput) (*ChatResult, error) {
	// 1. 验证模型（最早失败，不污染 DB）
	selection := input.ModelSelection
	model, ok := a.llmClient.ProviderModel(selection.AdapterName, selection.ProviderName, selection.ModelID)
	if !ok {
		return nil, fmt.Errorf("模型未找到: %s/%s/%s", selection.AdapterName, selection.ProviderName, selection.ModelID)
	}
	if len(input.Images) > 0 && !model.SupportsVision {
		return nil, fmt.Errorf("模型 %s 不支持图片输入，请切换支持视觉的模型", model.ID)
	}
	userContext, err := usercontext.Parse(input.Context)
	if err != nil {
		return nil, fmt.Errorf("上下文内容无效: %w", err)
	}

	ctx, cancel := context.WithCancel(a.ctx)
	defer cancel()

	// 2. 加载或创建 Session
	sess, isNew, err := a.loadOrCreateSession(ctx, input)
	if err != nil {
		return nil, fmt.Errorf("session 初始化失败: %w", err)
	}

	a.agent.Cancel(sess.SessionID)
	a.agent.RegisterCancel(sess.SessionID, cancel)
	defer func() {
		if ctx.Err() == nil {
			a.agent.UnregisterCancel(sess.SessionID)
		}
	}()

	// 3. 新会话自动生成标题（异步，与 agent LLM 调用并发）
	if isNew && sess.Title == "" {
		titleSeed := strings.TrimSpace(input.Message)
		if titleSeed == "" {
			titleSeed = userContext.TitleSeed()
		}
		switch {
		case titleSeed != "":
			go a.generateTitle(sess.SessionID, titleSeed, selection.AdapterName, selection.ProviderName, selection.ModelID)
		case len(input.Images) > 0:
			if err := a.session.UpdateSessionTitle(ctx, sess.SessionID, "图片会话"); err != nil {
				return nil, err
			}
		}
	}

	// 4. 获取下一个 turn ID
	turnID, err := a.session.NextTurn(ctx, sess.SessionID)
	if err != nil {
		return nil, fmt.Errorf("获取 turn ID 失败: %w", err)
	}

	// 5. 打开 git 仓库，提交用户在对话间隙的手动编辑
	s := a.settingsSnapshot()
	repo, repoErr := git.New(input.NovelID, s.GitName, s.GitEmail, a.logger)
	if repoErr != nil {
		a.logger.Warn("auto-commit: 打开 git 仓库失败，跳过本轮自动提交", "err", repoErr)
	} else {
		a.commitUserChanges(repo, turnID, sess.SessionID)
		defer a.commitAIChanges(repo, turnID, sess.SessionID, model.Name)
	}

	// 6. 解析 / 命令（skill 或 quick command），构建注入内容
	var slashInject string
	var injectName string
	if strings.HasPrefix(input.Message, "/") {
		parts := strings.Fields(input.Message)
		if len(parts) > 0 {
			cmdName := strings.TrimPrefix(parts[0], "/")
			if inj, name := a.resolveSlashCommand(input.NovelID, cmdName); inj != "" {
				slashInject = inj
				injectName = name
			}
		}
	}

	// 7. 持久化本轮消息（事务：System 消息 + slash inject + 用户消息原子写入）
	// system 消息在事务外构建（compress 模式），避免事务内读 DB 导致 SQLite 单连接死锁
	var sysMsgs *agentcfg.SystemMessages
	if isNew {
		var buildErr error
		sysMsgs, buildErr = agentcfg.BuildSystemMessages(ctx, a.db, input.NovelID, a.skill)
		if buildErr != nil {
			a.logger.Warn("构建 system 消息部分失败", "novel_id", input.NovelID, "err", buildErr)
		}
	}
	userMsg := &session.Message{
		SessionID:  sess.SessionID,
		TurnID:     turnID,
		Role:       "user",
		Content:    input.Message,
		Version:    sess.ActiveVersion,
		ToAPI:      true,
		ToFrontend: true,
		AgentType:  "main",
	}
	if err := chat.NewService(a.session.DB).SaveTurn(ctx, chat.TurnInput{
		NovelID: sess.NovelID, Model: *model, User: *userMsg, Images: input.Images,
		UserContext:    userContext,
		SystemMessages: sysMsgs, SlashInject: slashInject,
	}); err != nil {
		return nil, fmt.Errorf("持久化消息失败: %w", err)
	}
	a.emitEvent(ctx, "chat:message_saved", map[string]any{
		"session_id": sess.SessionID,
		"turn_id":    turnID,
	})
	if a.activity != nil {
		a.activity.AddActivity(ctx, activity.ActivityDelta{ConversationTurns: 1})
	}

	if injectName != "" {
		a.logger.Info("slash injected", "name", injectName, "session", sess.SessionID)
	}

	// 8. 构建消息列表：全部来自 DB（含系统消息/历史/用户消息）
	messages, err := a.loadLLMMessages(ctx, sess.SessionID, sess.ActiveVersion)
	if err != nil {
		return nil, fmt.Errorf("加载 API 消息失败: %w", err)
	}

	// 9. 运行 Agent 循环
	wails.EventsEmit(ctx, "chat:started", map[string]any{
		"session_id": sess.SessionID,
		"turn_id":    turnID,
	})

	result, runErr := a.agent.Run(ctx, agent.RunOptions{
		TurnID:          turnID,
		SessionID:       sess.SessionID,
		NovelID:         input.NovelID,
		Messages:        messages,
		AllowedTools:    agentcfg.Allowlist(agentcfg.MainAgent),
		ActiveVersion:   sess.ActiveVersion,
		Model:           model,
		AdapterName:     selection.AdapterName,
		ProviderName:    selection.ProviderName,
		AgentType:       "main",
		MaxTurns:        100,
		ReasoningEffort: selection.ReasoningEffort,
	})

	// 10. 最终回复已由 agent.Run() 内部 appendMsg 持久化，此处不重复存储
	if runErr != nil {
		a.logger.Error("对话失败", "err", runErr)
		outcome, saveErr := a.saveChatOutcome(sess.SessionID, turnID, runErr)
		if saveErr != nil {
			a.logger.Error("保存对话结局失败", "session_id", sess.SessionID, "turn_id", turnID, "err", saveErr)
		}
		// 统一 emit 结局事件：session.EventType 既是 DB 标记又是实时载荷，前端按同一套映射设 status
		wails.EventsEmit(ctx, "chat:turn_outcome", map[string]any{
			"turn_id":    turnID,
			"event_type": string(outcome.EventType),
			"reason":     outcome.Content,
		})
		return &ChatResult{
			SessionID: sess.SessionID,
			TurnID:    turnID,
			FinalText: result.FinalText,
		}, fmt.Errorf("%s", outcome.Content)
	}

	return &ChatResult{
		SessionID: sess.SessionID,
		TurnID:    turnID,
		FinalText: result.FinalText,
	}, nil
}

func (a *App) saveChatOutcome(sessionID string, turnID int, runErr error) (session.Message, error) {
	eventType := session.EventError
	var interruption agent.InterruptError
	switch {
	case errors.Is(runErr, context.Canceled):
		eventType = session.EventUserStopped
	case errors.As(runErr, &interruption):
		eventType = session.EventSystemInterrupted
	}
	outcome := session.Message{
		SessionID: sessionID, TurnID: turnID,
		Role: "system", EventType: eventType, Content: agent.FriendlyError(runErr),
		ToFrontend: true, ToAPI: false, AgentType: "main",
	}
	err := a.session.DB.Create(&outcome).Error
	return outcome, err
}

// loadOrCreateSession 加载已有 session 或创建新 session。
func (a *App) loadOrCreateSession(ctx context.Context, input ChatInput) (*session.Session, bool, error) {
	if input.SessionID != "" {
		var sess session.Session
		err := a.session.DB.WithContext(ctx).
			Where("session_id = ?", input.SessionID).
			First(&sess).Error
		if err == nil {
			if sess.NovelID != input.NovelID {
				return nil, false, fmt.Errorf("会话不属于当前小说")
			}
			return &sess, false, nil
		}
	}

	// 创建新 session
	sess := &session.Session{
		SessionID:      fmt.Sprintf("sess_%d_%x", input.NovelID, time.Now().UnixNano()),
		NovelID:        input.NovelID,
		ModelSelection: input.ModelSelection,
	}
	if err := a.session.DB.WithContext(ctx).Create(sess).Error; err != nil {
		return nil, false, err
	}
	if a.activity != nil {
		a.activity.AddActivity(ctx, activity.ActivityDelta{SessionsCreated: 1})
	}

	wails.EventsEmit(ctx, "chat:session_created", sess)
	return sess, true, nil
}

// loadLLMMessages 加载当前版本的模型请求历史，只执行 Session 的结构化映射。
// 时间前缀和原生状态由 Session 映射保留；历史配对、清理及协议转换由目标适配器负责。
func (a *App) loadLLMMessages(ctx context.Context, sessionID string, version int) ([]llm.Message, error) {
	msgs, err := a.session.GetMessagesForAPI(ctx, sessionID, version)
	if err != nil {
		return nil, err
	}
	result := make([]llm.Message, 0, len(msgs))
	for _, m := range msgs {
		message, err := m.ToLLMRequestMessage()
		if err != nil {
			return nil, err
		}
		result = append(result, message)
	}
	return result, nil
}

// generateTitle 用 LLM 为非流式调用生成对话标题（≤10 字）。
func (a *App) generateTitle(sessionID, userMessage string, adapterName adapter.Protocol, providerName, modelID string) {
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	messages := []llm.Message{
		{
			Role:    "system",
			Content: "基于用户消息，生成一个不超过10个字的对话标题。只需输出标题文本，不要添加引号、标点或者额外解释。",
		},
		{Role: "user", Content: userMessage},
	}

	title, err := a.llmClient.GenerateText(ctx, adapterName, providerName, modelID, messages, nil)
	if err != nil {
		a.logger.Warn("自动生成标题失败", "err", err)
		return
	}

	title = strings.TrimSpace(title)
	if len([]rune(title)) > 30 {
		title = string([]rune(title)[:30])
	}
	if title == "" {
		return
	}

	if err := a.session.UpdateSessionTitle(a.ctx, sessionID, title); err != nil {
		a.logger.Warn("更新标题失败", "err", err)
		return
	}

	wails.EventsEmit(a.ctx, "chat:title_updated", map[string]any{
		"session_id": sessionID,
		"title":      title,
	})
}

// ApproveTool 前端调用，响应审批请求。
func (a *App) ApproveTool(toolID string, approved bool, feedback string) error {
	return a.approvals.Complete(toolID, approved, feedback)
}

// SetApprovalMode 前端调用，切换审批模式并持久化。"auto" 自动批准，"manual" 等待用户操作。
func (a *App) SetApprovalMode(mode string) error {
	a.approvals.SetMode(mode)
	return a.updateSettings(func(s *config.AppSettings) {
		s.ApprovalMode = mode
	})
}

// CancelChat 前端调用，取消一个正在进行的对话。
func (a *App) CancelChat(sessionID string) {
	a.agent.Cancel(sessionID)
}

// CompressInput 是手动压缩请求的入参。
type CompressInput struct {
	SessionID      string             `json:"session_id"`
	ModelSelection llm.ModelSelection `json:"model_selection"`
}

// CompressResult 是手动压缩请求的返回值。
type CompressResult struct {
	TurnID int `json:"turn_id"`
}

// CompressContext 手动触发上下文压缩。仅在无进行中 turn 时允许。
func (a *App) CompressContext(input CompressInput) (*CompressResult, error) {
	if a.agent.IsRunning(input.SessionID) {
		return nil, fmt.Errorf("对话进行中，无法手动压缩上下文，请等待当前对话完成")
	}

	// 1. 加载 Session
	var sess session.Session
	if err := a.session.DB.Where("session_id = ?", input.SessionID).First(&sess).Error; err != nil {
		return nil, fmt.Errorf("session 不存在: %w", err)
	}

	// 2. 查找模型
	selection := input.ModelSelection
	model, ok := a.llmClient.ProviderModel(selection.AdapterName, selection.ProviderName, selection.ModelID)
	if !ok {
		return nil, fmt.Errorf("模型未找到: %s/%s/%s", selection.AdapterName, selection.ProviderName, selection.ModelID)
	}

	// 3. 获取下一个 turn ID（手动压缩独立成一个 turn）
	turnID, err := a.session.NextTurn(context.Background(), sess.SessionID)
	if err != nil {
		return nil, fmt.Errorf("获取 turn ID 失败: %w", err)
	}

	// 4. 构建消息列表：全部来自 DB
	messages, err := a.loadLLMMessages(context.Background(), sess.SessionID, sess.ActiveVersion)
	if err != nil {
		return nil, fmt.Errorf("加载 API 消息失败: %w", err)
	}

	// 5. 创建上下文（含 cancel，支持打断）
	ctx, cancel := context.WithCancel(a.ctx)
	defer cancel()
	a.agent.RegisterCancel(sess.SessionID, cancel)
	defer a.agent.UnregisterCancel(sess.SessionID)

	// 6. 初始化 runningTokens
	messages, err = llm.PrepareImageMessages(sess.NovelID, *model, messages)
	if err != nil {
		return nil, err
	}
	runningTokens := a.agent.InitRunningTokens(messages)

	// 7. 执行压缩
	// 注意：Compress 走 GenerateText 单次调用，不进入 agent loop，不需要 MaxTurns
	opts := agent.RunOptions{
		TurnID:          turnID,
		SessionID:       sess.SessionID,
		NovelID:         sess.NovelID,
		Messages:        messages,
		ActiveVersion:   sess.ActiveVersion,
		Model:           model,
		AdapterName:     selection.AdapterName,
		ProviderName:    selection.ProviderName,
		ReasoningEffort: selection.ReasoningEffort,
		AgentType:       "main",
	}

	if err := a.agent.Compress(ctx, &opts, runningTokens); err != nil {
		return nil, err
	}
	return &CompressResult{TurnID: turnID}, nil
}

// commitUserChanges 在 turn 开始时提交用户在对话间隙对章节文件的手动修改。
// git 操作失败只记日志，不阻塞对话流程。
func (a *App) commitUserChanges(repo *git.Repo, turnID int, sessionID string) {
	has, err := repo.HasUncommitted()
	if err != nil {
		a.logger.Warn("auto-commit: 检查未提交变更失败", "err", err)
		return
	}
	if !has {
		return
	}

	msg := fmt.Sprintf("turn %d: user manual changes\n\nSession: %s", turnID, sessionID)
	a.doCommit(repo, turnID, sessionID, "user", msg)
}

// commitAIChanges 在 turn 结束时提交 AI 对章节文件的所有修改。
// 通过 defer 调用，确保正常结束、用户打断、异常退出时都会执行。
func (a *App) commitAIChanges(repo *git.Repo, turnID int, sessionID string, modelName string) {
	has, err := repo.HasUncommitted()
	if err != nil {
		a.logger.Warn("auto-commit: 检查未提交变更失败", "err", err)
		return
	}
	if !has {
		return
	}

	msg := fmt.Sprintf("turn %d: AI changes\n\nSession: %s\n\nCo-authored-by: Goink (%s)", turnID, sessionID, modelName)
	a.doCommit(repo, turnID, sessionID, "ai", msg)
}

// doCommit 执行 git add + commit，并将 hash 写入 turn_commits 表。
func (a *App) doCommit(repo *git.Repo, turnID int, sessionID, commitType, msg string) {
	if err := repo.StageAll(); err != nil {
		a.logger.Warn("auto-commit: git add 失败", "err", err)
		return
	}

	hash, err := repo.Commit(msg)
	if err != nil {
		a.logger.Warn("auto-commit: git commit 失败", "err", err)
		return
	}

	tc := &rollback.TurnCommit{
		SessionID:  sessionID,
		TurnID:     turnID,
		CommitType: commitType,
		CommitHash: hash,
	}
	if err := a.db.Create(tc).Error; err != nil {
		a.logger.Warn("auto-commit: 写入 turn_commits 失败", "err", err)
		return
	}

	a.logger.Info("auto-commit: 提交成功", "turn", turnID, "type", commitType, "hash", hash[:7])
}
