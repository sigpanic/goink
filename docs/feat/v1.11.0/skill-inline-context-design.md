# 技能结构化迁移与内联占位设计

> 状态：设计已确认；后端（commit 1）已落地，前端待实现
> 前置：`quote-to-chat-design.md`（引用结构化、user_context、版本化渲染器）
> 目标：把 skill 从“后端解析 `/` + 隐藏消息注入”迁移为前端结构化 item；输入框内 skill / quote 以节点内联展示，同时在 content 原位置保留占位文本供模型理解。

## 1. 结论摘要

- **前端解析**：skill 由前端在斜杠菜单选择后解析成结构化 item，后端不再解析 `/`。
- **SkillNode**：输入框内 skill 是内联节点（chip），位置由光标决定，可出现在句子任意位置。
- **占位文本**：节点向 content 输出占位：
  - skill → `[skill name]`
  - quote → `[引用#N]`
- **编号**：quote 按每条消息插入顺序编号 `#1`、`#2`…，发送后重置，删除中间项不重排。
- **模型渲染**：所有 item 的渲染块统一放在正文前，content 原样保留占位；不打断句子。
- **展示渲染**：消息气泡按 item 的 `offset + placeholder` 把占位替换成 chip；旧数据回退到“chip 在上、正文在下”。
- **不升版本**：项目未发版，直接修改 `user_context` v1 与 quote 渲染器 v1；发版后冻结。
- **不迁移旧数据**：旧隐藏消息、旧 `/name` 正文原样保留；新逻辑只影响新消息。

## 2. 背景与现状

迁移前：

- 前端斜杠菜单只把 `/name ` 写进 textarea，content 保留 `/name`。
- 后端只在“文本以 `/` 开头”时解析，`resolveSlashCommand` 渲染文本，`SaveTurn` 写一条 `ToFrontend=false` 的隐藏 user 消息。
- 模型看到“隐藏技能消息 + 可见用户消息”。

问题：

- 位置信息只在文本里，后端解析容易误判，且只支持行首。
- 前端无法把 skill 展示成 chip，输入框体验与 quote 不一致。
- 隐藏消息让同一语义有两份存储。

引用侧已经完成结构化：前端传完整 quote 数据，后端只校验、存储、渲染。

## 3. 核心决策

| 决策 | 结论 |
|---|---|
| skill 解析位置 | 前端 |
| 输入框展示 | 内联 SkillNode，和 QuoteNode 同级 |
| content 是否保留 `/name` | 不保留，由节点输出 `[skill name]` 占位 |
| quote 占位 | `[引用#N]`，N 为消息内编号 |
| 模型渲染顺序 | 所有 item 块在前，正文在后 |
| 渲染器版本 | 直接改 v1，不新增 v2 |
| 旧数据 | 不迁移 |
| offset 单位 | Unicode 码点 |
| quote 编号范围 | 每条消息重置 |
| 删除中间 quote | 编号不重排 |

## 4. 数据结构

消息仍为 `content + extra_metadata.user_context.items`，item 增加两个仅用于展示/校验的字段：

```json
{
  "content": "把 [引用#1] 和 [skill style] 一起改得紧凑些",
  "items": [
    {
      "type": "quote",
      "v": 1,
      "offset": 2,
      "placeholder": "[引用#1]",
      "data": {
        "index": 1,
        "id": "q_xxx",
        "path": "chapters/012.md",
        "line_start": 45,
        "line_end": 47,
        "quote": "他慢慢地走过去……",
        "note": "这句太拖沓"
      }
    },
    {
      "type": "skill",
      "v": 1,
      "offset": 10,
      "placeholder": "[skill style]",
      "data": {
        "name": "style",
        "mode": "manual",
        "path": "skills/style.md",
        "content": "……原始 markdown 快照……"
      }
    }
  ]
}
```

字段说明：

| 字段 | 说明 |
|---|---|
| `offset` | 占位在 content 中的起始码点位置 |
| `placeholder` | 节点输出到 content 的文本，展示时用于替换 |
| `quote.data.index` | 消息内编号，用于占位与渲染块头 `【引用#N】` |
| `skill.data.path` | 技能文件路径，随渲染告知模型位置，便于它按需修改 |
| `skill.data.content` | 插入时的原始 markdown 快照（含 frontmatter） |

版本策略：

- `user_context.v` 仍为 1；本次是未发版前的字段扩展。
- quote / skill 渲染器 v1 直接修改，不做 v2；发版后冻结。
- 旧消息没有 `offset` / `placeholder`，展示回退。

## 5. 前端流程

### 5.1 斜杠菜单

- 触发条件从“文本以 `/` 开头”改为“光标前存在 `/query`”，支持句子中间调用。
- 选中命令后：
  - 删除光标前的 `/query` 文本；
  - 在光标处插入 SkillNode；
  - 关闭菜单，光标落到节点之后。

### 5.2 读取技能正文

- `ListSlashCommands` 条目增加 `path`：
  - novel → `skills/{name}.md`
  - user → `~/.goink/skills/{name}.md`
  - builtin → `/builtin/skills/{name}.md`
- 前端用现有 `GetContent(novelID, path)` 读取原始 markdown，作为插入时的正文快照。
- 不新增 `ResolveSkill` 接口。
- 读取失败或为空：提示错误，不插入节点。

### 5.3 SkillNode

- `DecoratorNode`，`isInline()`、`isKeyboardSelectable()`。
- 数据：`{name, mode, path, content}`。
- `getTextContent()` 返回 `[skill name]`，content 由此保留原位置占位。
- chip 展示技能名与 mode 标签；点击可展开正文预览（可选）。
- 退格整块删除；撤销/重做沿用 Lexical 历史。
- 草稿持久化随编辑器状态 JSON 一起保存，恢复时无需重新解析。

### 5.4 QuoteNode 与编号

- `getTextContent()` 从空串改为 `[引用#N]`。
- 编号在插入时分配：当前消息已有 quote 的最大编号 + 1。
- 发送或清空输入框后，下一条消息从 #1 重新开始。
- 删除中间 quote 不重排，占位随节点一起删除。
- 草稿恢复后继续使用已持久化的编号，避免重复。

### 5.5 发送导出

- `content`：从文档提取纯文本，节点占位自然出现。
- 每个节点导出 item：
  - `offset` = 占位起始码点位置；
  - `placeholder` = 节点文本；
  - quote 额外带 `index`。
- items 按文档顺序排列。
- 导出前校验 `content[offset:offset+len(placeholder)] == placeholder`，不一致时不发送并提示（编辑器状态异常）。

## 6. 后端流程

### 6.1 接收与校验

- `usercontext.Parse` 的客户端白名单从只允许 quote 扩展为 quote + skill。
- skill 校验：
  - `name` 非空、长度上限；
  - `mode` 只能是 `auto` / `manual` / `always`；
  - `path` 允许为空；非空时只接受 `skills/`、`~/.goink/skills/`、`/builtin/skills/` 三种前缀，要求 `.md` 结尾、无换行、无 `..`、长度上限；
  - `content` 长度上限，超长截断并追加事实说明；
  - `offset` 非负；`placeholder` 可选，存在时校验与 content 对应位置一致。
- 客户端只能提供 name/mode/path/content，渲染文本仍由后端模板生成，防止伪造 `<system-reminder>` 结构。
- `path` 在同一批校验里限制来源，是因为它会进入注入文案：不设白名单等于允许客户端把模型引向任意文件。

### 6.2 正文规范化

- manual 与 auto 都按原文保存（含 YAML frontmatter），历史消息因此能还原当时的技能文件；
- always：不存正文，渲染器只输出提醒；
- 解析阶段只做长度截断与字段规范化，不剥离 frontmatter，正文解释权留给渲染器。

### 6.3 渲染

- 编排器保持“所有 item 块前置，再拼 content”。
- skill v1：文案点明正文占位 `[skill name]` 与注入内容的对应关系；path 存在时附上“技能文件位于 …”，让模型知道可改哪个文件。
- quote v1：块头增加编号，例如 `【引用#1】（chapters/012.md 第 45–47 行）`；无 index 的旧数据保持原格式。
- `offset` / `placeholder` 不参与模型渲染，只透传给前端展示。

### 6.4 写入与兼容

- `chat.Service.SaveTurn` 删除 `SlashInject` 与隐藏消息写入，只写一条可见用户消息。
- `app.Chat` 删除 `/` 前缀解析；`resolveSkillItem` 移除。
- 旧消息里的隐藏 skill 消息原样保留，前端不展示，无需迁移。
- 压缩后的新消息不复制 metadata，skill / quote 随摘要消失，与引用一致。

### 6.5 斜杠命令列表

- `ListSlashCommands` 条目增加 `path` 字段，前端据此读取正文；其余字段不变。

## 7. 模型输入示例

```
<system-reminder>
用户消息中的 [skill style] 对应快捷指令「style」，技能文件位于 ~/.goink/skills/style.md。请根据该指令的内容和用户需求进行工作。

---
（skill 原文快照，含 frontmatter）
---
</system-reminder>

【引用#1】（chapters/012.md 第 45–47 行）
> 他慢慢地走过去……

把 [引用#1] 和 [skill style] 一起改得紧凑些
```

- 技能块与引用块顺序按 items 数组；
- 正文保留 `[引用#1]`、`[skill style]` 占位，模型可据此理解位置；
- 与迁移前相比，信息量一致，只是隐藏消息合并进了同一条用户消息。

## 8. 消息回显

- `types.ts` 解析 `user_context.items`，得到 `{type, offset, placeholder, data}` 列表。
- 气泡渲染：
  1. 按 offset 升序处理；
  2. 若 `placeholder` 存在，把 content 中对应文本替换成 chip；
  3. 若没有 placeholder（旧数据），在 offset 处插入 chip；
  4. 没有 offset 的 item 回退到“所有 chip 在上、正文在下”。
- quote chip 展示章节名称与编号；skill chip 展示名称与 mode。
- 复制消息：保留 content 原文（含占位），quote 原文/批注按现有方式附加；是否把占位替换成 chip 文案待定（见第 12 节）。

## 9. 兼容与边界

| 场景 | 处理 |
|---|---|
| 旧隐藏 skill 消息 | 保留在 DB；`ToFrontend=false`，不展示 |
| 旧消息无 offset | 回退 chip 在上、正文在下 |
| 旧版本应用读新消息 | 未知 skill item 跳过并记 warn；offset 被忽略，展示退回上方 |
| 手动键入 `/style` | 不生成 skill item：`/` 只是菜单触发符，不进入 content，发送时也不解析 |
| 技能文件之后被修改 | item 是插入时快照，历史不变 |
| 读取技能正文失败 | 阻止插入并提示 |
| 一条消息多个 skill / quote | 按文档顺序导出，编号与渲染顺序一致 |
| always 模式 | 正文为空，渲染提醒；会话开头注入保持不变 |
| 占位与 content 不一致 | 发送前前端校验；后端 Parse 按码点再校验一次并拒绝 |
| 节点两侧空白 | 占位按原文本输出；不自动增删空格，必要时前端在插入时保持用户原有空格 |

## 10. 测试清单

后端：

- skill codec：客户端输入解析、manual/auto 原文保留（含 frontmatter）、always 空正文、超长截断、path 白名单校验、渲染 golden（三种 mode + 无 path）。
- `usercontext.Parse`：允许 skill、拒绝非法 mode/name/超长、offset 与 placeholder 校验。
- quote 渲染块带 `#N`；无 index 时保持旧格式。
- `SaveTurn`：不再写隐藏消息；旧测试行数断言更新。
- `ListSlashCommands` 返回 path。

前端：

- 斜杠菜单在句子中间触发、插入 SkillNode、删除 `/query` 文本。
- QuoteNode 占位 `[引用#N]`、编号递增、删除不重排、草稿恢复。
- 发送导出 offset/placeholder，内容与占位一致。
- 气泡按 offset 内联替换占位；旧数据回退。
- 复制消息行为。

## 11. Commit 路线

1. `feat(usercontext): accept client skill items and expose slash command paths`
   - skill codec、Parse 白名单与校验、ListSlashCommands path、移除 `/` magic 与隐藏消息、测试。
2. `feat(chat): insert inline skill nodes and export placeholder offsets`
   - SkillNode、斜杠菜单任意位置触发、GetContent 取正文、QuoteNode 占位与编号、导出 offset/placeholder、草稿。
3. `feat(chat): render inline quote and skill placeholders in messages`
   - types 解析、气泡按 offset 展示、复制、旧数据回退、测试。
4. `docs(feat): record skill inline context design`
   - 本文档。

## 12. 待确认 / 后续

1. 复制消息时占位如何处理：
   - 保留原始占位（当前建议），或替换成可读 chip 文案。
2. SkillNode 是否需要在输入框内支持点击查看完整正文。
3. 后端 quote 的 `index` 兜底（缺省按数组序号）待前端显式传值后收紧为报错。

## 13. 本轮不做

- 旧数据迁移。
- skill 渲染器 v2 / 版本升级。
- 消息体改为 segments 模型。
- 输入框内编辑 skill 正文。
