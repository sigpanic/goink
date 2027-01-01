package app

// ListSlashCommandsInput 是 ListSlashCommands 的入参。
type ListSlashCommandsInput struct {
	NovelID int64 `json:"novel_id"`
}

// SlashCommand 是斜杠菜单的统一条目，数据源来自 skill store，Type 直接对应 skill mode。
// Path 是技能文件的读取路径，前端据此调用 GetContent 快照正文。
type SlashCommand struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	Type        string `json:"type"` // "auto" | "manual" | "always"（对应 skill mode）
	Path        string `json:"path"`
}

// ListSlashCommands 返回所有 skill 对应的斜杠菜单条目。
func (a *App) ListSlashCommands(input ListSlashCommandsInput) []SlashCommand {
	if a.skill == nil {
		return nil
	}
	meta := a.skill.ListMeta(input.NovelID)
	result := make([]SlashCommand, 0, len(meta))
	for _, m := range meta {
		result = append(result, SlashCommand{
			Name:        m.Name,
			Description: m.Description,
			Type:        m.Mode,
			Path:        slashSkillPath(m.Source, m.Name),
		})
	}
	return result
}

// slashSkillPath 把 skill 来源映射成 GetContent 可读取的路径：
// novel 级在小说仓库内，user 级在全局目录，builtin 级从内存读取。
func slashSkillPath(source, name string) string {
	switch source {
	case "user":
		return "~/.goink/skills/" + name + ".md"
	case "novel":
		return "skills/" + name + ".md"
	default:
		return "/builtin/skills/" + name + ".md"
	}
}
