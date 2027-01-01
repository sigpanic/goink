# 选中文本引用到对话（Issue #101）实现设计

> 状态：设计已确认（待实现）
> 目标：用户选中正文后一键把这段文字带进聊天输入框，作为可折叠的引用块；可选附一句批注，随指令一起发送。引用正文直接注入模型上下文，由 AI 自行决定改哪一段，改动用现有 `edit` 工具的 `search_replace` 与审批 diff 落地。
> 本轮只做引用。skill 迁移到同一套结构化机制只留路线，不实现。

## 1. 结论摘要

- 编辑器：Monaco 选区旁悬浮「添加到对话」按钮，右键菜单提供同入口；点击后可选填批注。
- 聊天输入框从 `<textarea>` 换成 Lexical 富文本输入，引用是内联原子节点，和文字混排、可折叠。
- 消息分两层：`content` 只存用户原始输入；结构化数据存 `extra_metadata.user_context.items`。
- 模型输入在请求时由**版本化渲染器**生成，不落库渲染副本，也不写隐藏消息。
- 前端只读 `items` 渲染折叠块，永远拿不到渲染文本。
- 每个 item 带 `type + v + data`，已发布版本的渲染器永久冻结，用 golden test 保证历史稳定。
- 引用正文直接注入；单条注入设 2000 字上限，超出截断并标注，存储侧另有 20000 字硬上限。
- 不做：批注持久化之外的批注管理（编辑器高亮、侧栏列表、MCP 工具）、skill 迁移实现、预览模式引用。

## 2. 背景与现状

Issue #101 的诉求：生成内容后经常要改个别句子，如果能把某段标记出来并附上意见，体验会好很多。

现有链路：

| 环节 | 现状 |
|---|---|
| 编辑器 | Monaco，`frontend/src/components/content/ContentEditor.tsx`；右键菜单 `context-menu/useEditorContextMenu.ts` 已封装 `selectedText()` 与 `buildItems()` |
| 输入框 | `frontend/src/components/chat/ChatInput.tsx` 使用原生 `<textarea>`，草稿由 `useChatInputDraft.ts` 管理，斜杠菜单依赖 `textarea.value` |
| 发送 | `ChatPanel.handleSend(content, images)` → `app.ChatInput{message, images}`；消息回显走 `MessageBubble` 的 Markdown |
| 消息存储 | `session.Message` 已有 `extra_metadata` JSON 列；前端查询只剔除 `llm_state`，其余透传（`internal/session/message_page.go`） |
| 模型输入 | `app/chat.go` 的 `loadLLMMessages`、`internal/agent/agent.go`、`internal/agent/compress.go` 全部经由 `session.ToLLMRequestMessage` |
| skill 注入 | `/name` 由 `app.resolveSlashCommand` 解析，渲染文本作为一条 `ToAPI:true, ToFrontend:false` 的隐藏 user 消息落库（`internal/chat/service.go`） |
| 改句能力 | `internal/mcp_tools/rw_tools.go` 的 `EditTool` 支持 `search_replace` / `line_range_replace`，修改走审批 diff；匹配失败有 `fuzzyHint` |

`extra_metadata` 适合放结构化数据的原因：

- 写入时 `WithLLMMessage` 只覆盖 `images/tool_calls/llm_state` 等已知字段，未知字段原样保留。
- 前端投影只剔除 `llm_state`，结构化字段能直接到达前端。
- 前端已有 `parseImages` / `parseToolDisplays` 这类解析先例。

为什么输入框必须换成富文本：

- `<textarea>` 只能承载纯文本，无法内嵌折叠引用块。
- 「透明 textarea 叠一层镜像渲染」不可行：镜像里引用块的宽度和底层 `\uFFFC` 字符宽度对不上，换行后光标与选区必然错位。
- 顶部 chip 行方案实现最简单，但用户明确要求引用与文字混排，本轮不采用；保留为回退路径（见第 14 节）。

## 3. 交互流程

主流程：

1. 在正文或大纲编辑模式下选中一段文字。
2. 选区末尾上方（空间不足时下方）浮出「添加到对话」按钮。
3. 点击按钮：引用插入聊天输入框，选区旁弹出批注浮层。
4. 批注可选：浮层内输入后点「确定」才写回引用块；取消、Esc、点击浮层外都丢弃。输入过程不触发编辑器更新，避免焦点被抢回输入框。
5. 用户在输入框继续写指令，Enter 发送（Shift+Enter 换行）。
6. 发送后输入框与引用一起清空；消息气泡里显示折叠引用块 + 批注。

右键入口：

- 有选区时右键菜单出现「添加到对话」，放在复制/粘贴之后、全选之前。
- 点击后复用同一套逻辑，锚点取选区末尾。
- 无选区时该项禁用。

边界：

- 只在 Monaco 编辑态（`content`、`outline-edit`）提供入口；`preview` 视图与只读 tab 不提供。
- 多光标只取第一个非空选区。
- 一次可添加多个引用，内容按插入顺序排列。
- 单条选区超过 20000 字时前端阻止添加并提示缩小范围；2000–20000 字之间允许，注入时截断。

## 4. 数据结构

### 4.1 消息本体

| 字段 | 内容 |
|---|---|
| `content` | 用户原始输入（含 `/skill` 之类前缀），不含任何后端注入文本 |
| `extra_metadata.user_context` | 结构化上下文，见下 |

`user_context` 结构：

```json
{
  "user_context": {
    "v": 1,
    "render_v": 1,
    "items": [
      {
        "type": "quote",
        "v": 1,
        "data": {
          "id": "q_1",
          "path": "chapters/012.md",
          "line_start": 45,
          "line_end": 47,
          "quote": "他慢慢地走过去，心里想了很多很多事……",
          "note": "这句太拖沓"
        }
      }
    ]
  }
}
```

### 4.2 三层版本

| 版本 | 管什么 | 升级示例 |
|---|---|---|
| `user_context.v` | 数据结构（字段增删） | quote 增加「选区类型」字段 |
| `render_v` | 消息级编排（顺序、分隔、整体包裹） | 把「用户引用了以下原文」换成别的引导语 |
| `items[].v` | 单个类型的内容渲染 | 引文排版、批注格式、截断说明写法 |

三层必须分开：只做 item 级版本，改一下 item 之间的空行或引导语，历史文本照样漂移。

### 4.3 item 形状

item 统一为 `{type, v, data}`，`data` 由各类型自定义。这样新增类型不动顶层 schema，也不影响前端读取其他类型。

quote data：

| 字段 | 说明 |
|---|---|
| `id` | 本地唯一（`q_1`、`q_2`…），用于输入框节点与前端 key，不注入模型 |
| `path` | `chapters/012.md` 或 `outlines/012.md`，跨 tab 场景必须带 |
| `line_start` / `line_end` | 1-based，仅提示与展示 |
| `quote` | 选中瞬间的原文快照，首尾 trim，内部空白与换行原样保留 |
| `note` | 可选批注 |

skill data（迁移时）：`{name, mode, content}`，`content` 同样是快照，不存 skill 引用。

### 4.4 上限

| 上限 | 值 | 触发时机 | 行为 |
|---|---|---|---|
| 单条 quote 存储 | 20000 字（rune） | 添加引用时、后端解析时 | 前端阻止并提示；后端拒绝整个请求并返回明确错误 |
| 单条注入 | 2000 字（rune） | 渲染时 | 截断并追加事实说明 |
| 单条消息 items 总正文 | 50000 字 | 后端解析时 | 拒绝请求 |

存储保留完整快照（前端展开要看全文），注入才截断；截断按 rune 计数，避免切碎多字节字符。

## 5. 渲染

### 5.1 结构

分三层，依赖方向单向：`usercontext` → `base`，`usercontext` → `quote` → `base`。

| 包 | 依赖 | 职责 |
|---|---|---|
| `internal/usercontext/base` | 标准库 | `Item` 类型、`Codec` 接口、跨类型文本工具（按 rune 截断、标签转义、行号格式化） |
| `internal/usercontext/quote` | base | 实现 `Codec`：`Data`、校验、版本分派；`render_v1.go` 放 v1 实现 |
| `internal/usercontext` | base + quote | `Context`、类型注册表、`Parse`/`Decode`/`Render` 编排、`render_v` |

- 子包不反向依赖父包；新增类型 = 新子包实现 `Codec` + 父包注册表加一行 + import。
- 父包按 `render_v` 选编排器，逐项交给 `Codec.Render`，按 items 顺序用空行连接。
- 版本号由**后端**在创建消息时写入当前版本；前端只传结构化数据，不能指定版本。

### 5.2 quote v1

规则：

- 用 `<quote>` 标签包裹原文，不用 Markdown 的 `>`：原文可能含空行，blockquote 会被截断。
- 只对正文转义 `&` 和 `<`，防止原文里的 `</quote>` 破坏结构，`>` 保留原样。
- 描述行只陈述事实：路径、行号；单行写「第 45 行」，跨行写「第 45–47 行」。
- 批注紧跟所属引用，不汇总到末尾；批注为空时整段省略。
- 不出现「只改这句」「不要动其他地方」之类祈使句，改不改由用户自己的文字决定。

单条带批注：

```
用户引用了以下原文（chapters/012.md，第 45–47 行）：
<quote>
他慢慢地走过去，心里想了很多很多事……
</quote>

用户对这段的批注：这句太拖沓
```

多条按插入顺序逐段输出，每段自成一块。超长截断时在 `</quote>` 后追加一行事实说明：

```
用户引用了以下原文（chapters/012.md，第 45–120 行）：
<quote>
（前 2000 字）
</quote>

（原文过长，以上为前 2000 字，全文共 18342 字）

用户对这段的批注：这段整体太散
```

### 5.3 skill v1（迁移时）

复刻现有 `<system-reminder>` 输出，保证迁移前后模型看到的内容一致；迁移完成后 `resolveSlashCommand` 只负责生成 `data`，渲染交给注册表。

### 5.4 请求形态

`ToLLMRequestMessage` 对 `role=user` 且有 `user_context` 的消息：

```
[{发送时间}] {编排器输出}

{content}
```

时间前缀保持在最前，沿用现有逻辑；`ToLLMMessage`（存储往返）不做任何渲染，保持原始内容。

### 5.5 三条硬约束

1. **已发布版本的渲染器永久冻结**：v1 只能新增 v2，不能修改 v1 的行为。
2. **冻结靠 golden test，不是靠「函数还在」**：旧函数若依赖后来被改动的公共工具，输出照样会变；每个已发布版本的每个类型都要有固定输入的 golden 测试，CI 全量跑。
3. **渲染器纯函数、自包含**：不读时间、配置、数据库、skill store；需要的公共逻辑随版本自带或同步冻结。

未知版本处理：优先精确匹配；缺失时回退到该类型最高版本并记 warn；类型完全未知则跳过该 item 并保留原始数据，不得让整条消息渲染失败。

## 6. 发送链路

1. 前端 `ChatInput` 增加通用字段 `Context string`（JSON 文本），发送时由输入框把引用节点导出为 `{v, items}`，`message` 只放用户文字。
2. 后端 `app.ChatInput` 增加 `Context string`，解析为规范化结构：类型白名单、字段校验、长度上限、写入版本号；**绝不把客户端 JSON 整包合并进 `extra_metadata`**——那里还有 `tool_calls`、`llm_state` 等会被 LLM 映射消费的字段，整包合并等于开放伪造入口。
3. `chat.Service.SaveTurn` 把规范化后的 `user_context` 写入主消息 metadata；同一事务写主消息，不再为引用写隐藏消息。
4. 放宽「消息不能为空」校验：`content` 为空但 items 非空时允许发送，模型输入靠渲染结果。
5. 自动标题：`content` 为空时用第一条 quote 原文截断生成，避免出现无意义标题。
6. 旧数据兼容：没有 `user_context` 的消息按原样处理；skill 隐藏消息照旧工作，两套机制在渲染层互不干扰。

## 7. 前端回显

- `types.ts` 的 rebuild 路径解析 `extra_metadata.user_context.items`，挂到 turn 上；实时发送的 turn 也要立刻带上，否则刚发出的一轮要刷新才出现。
- `MessageBubble` 只读 items 渲染折叠块，不回退解析 `content`。
- 折叠态一行：引号图标 + 章节名称（来自章节列表缓存，缺失时回退 path） · 行号 + 字数；有批注时下一行小字直接显示批注（批注是用户自己的表达，默认可见）。
- 点击展开完整原文；展开内容来自 `data.quote`，与注入模型的内容同源。
- 展示组件与输入框内的引用块共用同一套视觉（输入框是可编辑变体，气泡是只读变体）；UI 样式可自由演进，不受渲染器版本约束。
- 复制消息：用 items 重新拼人类可读文本（路径、行号、完整原文、批注），不含 `<quote>` 标签、截断说明和 `render_v` 相关文本。

## 8. 编辑器侧

### 8.1 选区工具栏定位

- 位置：`editor.getSelection().getEndPosition()` → `editor.getScrolledVisiblePosition()` → 叠加编辑器 DOM 矩形。
- 渲染：编辑器容器内绝对定位；优先选区末行上方 8px，不足则放下方，左右 clamp。
- 重算：`onDidChangeCursorSelection`、`onDidScrollChange`、`ResizeObserver`。
- 隐藏：选区为空、选区移出视口、tab 切换、编辑器卸载。
- 按钮 `onPointerDown` 必须 `preventDefault()`，否则 Monaco 先失焦清选区，点击时拿不到文本。

### 8.2 选区提取

- 文本：`model.getValueInRange(selection)`，首尾 trim，内部空白不折叠。
- 行号：起止 `lineNumber`，1-based。
- 只取第一个非空选区；超过 20000 字直接阻止并提示。

### 8.3 右键菜单

- `useEditorContextMenu` 增加可选参数 `{ onQuote?: () => void }`，未传时不展示该项。
- 点击后先 `closeMenu()`，再执行与悬浮按钮相同的动作。

### 8.4 批注浮层

- 锚点复用选区位置，弹出 2 行左右的小 textarea，占位「可选：给这段写点批注」。
- 浮层内是本地草稿；点「确定」或 `Ctrl/Cmd+Enter` 才写回引用节点，取消、Esc、点击浮层外都丢弃。
- 不逐字写回：逐字 `editor.update` 会重渲染引用节点并抢走输入焦点。
- 关闭：确认/取消、Esc、点击浮层外、引用块被删除、切换 tab。
- 浮层内部 `onPointerDown` 同样 `preventDefault()`，避免编辑器抢焦点。

### 8.5 入口可见性

`ContentPanel` 只在 `viewMode` 为 `content` / `outline-edit` 且 `!activeTab.readOnly` 时传 `quoteSource = {novelId, path}`（大纲编辑取 `outlinePath`）；`undefined` 时 `ContentEditor` 不渲染工具栏、不注册右键项。

## 9. 聊天输入框

### 9.1 选型

`lexical` + `@lexical/react` 0.54.0；`@lexical/react` 的 `yjs` peer 标记 optional，无需安装；React 19 满足 `>=18`。

### 9.2 装配

- `LexicalExtensionComposer` + `defineExtension`（依赖 `RichTextExtension`、`HistoryExtension`，并注册 `ChatQuoteNode`）；`contentEditable={null}` 后由组件自己渲染 `ContentEditable` 和占位浮层。
- 引用插入、批注更新、设置文本走自定义命令（`INSERT_QUOTE_COMMAND` 等），命令式句柄只负责 dispatch。
- 拦截格式化命令，保持纯文本语义。
- 粘贴：只取 `text/plain`；剪贴板带图片时走现有 `importImages`。
- 回车：`KEY_ENTER_COMMAND` 中非 Shift 时阻止默认并发送；`event.isComposing` 或 `editor.isComposing()` 为真时放行，避免拼音上屏误发送。
- 自动高度：根节点 `max-height: 180px; overflow-y: auto`。
- 禁用态：`editable={!disabled}`，发送按钮同步禁用。

### 9.3 QuoteNode

- `DecoratorNode`，`isInline()`、`isKeyboardSelectable()` 为 true，方向键可跨过，Backspace 一次删整块。
- `decorate()` 渲染 `QuoteChip`；`createDOM()` 返回空 `span`。
- `exportJSON/importJSON` 存 quote data，供草稿恢复。
- `getTextContent()` 返回空串，避免引用干扰斜杠命令判定与纯文本统计。

### 9.4 QuoteChip

- 折叠一行：引号图标 + 章节名称 + 行号 + 原文截断 + 有批注时的角标。
- 章节名称复用 `describeFile` 从章节列表缓存解析（章节显示「第 N 章 标题」，卷纲、故事状态、技能各有名称）；缓存缺失时回退文件路径，路径保留在 `title` 属性里。
- 输入框内不弹 hover 详情，避免遮挡正在编辑的内容；消息气泡里 hover 显示完整原文与批注。
- 点击就地展开/收起；展开后可编辑批注、删除引用。
- × 删除节点，批注随节点消失。

### 9.5 投递

`useComposerBridgeStore` 保存编辑器侧发来的引用：`handler` 已注册则直接插入，否则入队，`ChatRichInput` 挂载时 flush。插入位置为当前光标处，无光标则追加到末尾。当前布局下 `ChatPanel` 常驻挂载，队列只是挂载顺序兜底。

### 9.6 斜杠菜单

- 判定沿用「输入文本以 `/` 开头」，文本取 `$getRoot().getTextContent()`。
- 菜单定位改为光标矩形：`window.getSelection().getRangeAt(0).getBoundingClientRect()`。
- 命令名仍是普通文本，与引用节点互不影响。

### 9.7 发送

提交时遍历文档，按顺序抽取 QuoteNode 的 `data` 组成 items，`content` 取普通文本；两者一起交给 `Chat`。发送后清空文档并保持焦点。

## 10. 草稿

- 新 key `goink_chat_composer_<draftKey>`，值 `{v:1, state: editorState.toJSON()}`。
- 旧 key `goink_chat_draft_<draftKey>`：新 key 不存在时读取并按换行切成段落构造初始状态，随后删除旧 key。
- 沿用 300ms 防抖落盘、`beforeunload` flush、`draftKey` 切换先 flush 旧 key 再恢复新 key。
- 版本不认识时只保留可提取的纯文本，丢弃引用节点，不阻塞输入。
- 图片草稿 key 不变。

## 11. 边界与失败处理

| 场景 | 处理 |
|---|---|
| 引用原文之后被改 | 快照不变；`search_replace` 失配时返回现有 hint，不会误改其他内容 |
| 章节删除/重命名 | 仍按快照与旧 path 发送；AI 读取失败返回正常工具错误 |
| 选区 2000–20000 字 | 允许引用，注入截断并标注；AI 可用 `read` 读完整文件 |
| 选区超过 20000 字 | 前端阻止并提示缩小范围；绕过前端时后端拒绝 |
| 只有引用没有文字 | 允许发送；内容为空时靠 items 渲染，标题用原文生成 |
| 引用块删除后浮层仍开着 | 浮层检测节点存在性，节点消失即关闭 |
| 中文输入法上屏回车 | `isComposing` 守卫，不触发发送 |
| 粘贴富文本/Word | 只保留纯文本 |
| 未知 item 版本 | 回退该类型最高版本并记 warn；类型未知则跳过并保留数据 |
| 只读/预览模式 | 不提供引用入口 |

## 12. 测试与验证

单元测试：

- `internal/usercontext`：白名单解析、版本写入、超限拒绝、截断位置（rune）、未知版本回退。
- 每个已发布渲染器的 golden 测试：固定输入 → 固定输出，新增版本不得修改旧用例。
- 编排器：多条引用顺序、空 items、quote 与 skill 混排。
- `session.ToLLMRequestMessage`：时间前缀 + 渲染结果 + content 的拼接；无 `user_context` 时行为不变。
- 前端：items 导出/草稿往返；折叠块渲染；`ChatComposer.test.tsx` 重写（原 20 余处 `fireEvent.input` 失效）。

手动验证（Wails 真机，各平台至少一次）：

1. 中文输入法：拼音过程回车不发送。
2. 斜杠命令：开头 `/`、过滤、上下键、Enter；与引用混排不误判。
3. 撤销/重做：输入、插入引用、删除引用的行为。
4. 粘贴：纯文本、富文本、图片。
5. 草稿：刷新、切会话、发送失败回填。
6. 引用链路：选中 → 批注 → 发送 → 气泡折叠/展开 → AI 审批 diff 只改目标段。
7. 超长选区：2000–20000 字截断注入，超过 20000 字被阻止。
8. 只读 tab 与预览模式无入口。

命令：

```bash
go build ./...
go test ./...
golangci-lint run

cd frontend
npm run lint
npm run test
npm run build
npm run i18n:check
```

## 13. Commit 路线

1. `chore(frontend): add lexical dependencies for rich chat composer`
   `package.json` / `package-lock.json`。
2. `feat(chat): store structured user context and render it for the model`
   `internal/usercontext`（schema、解析、v1 渲染器、golden 测试）、`app.ChatInput.Context`、`SaveTurn` 写入与校验、`session.ToLLMRequestMessage` 接入、空内容放宽、标题兜底。
3. `feat(chat): replace textarea composer with rich input supporting quote items`
   Lexical 装配、`QuoteNode`、`QuoteChip`、桥接 store、斜杠菜单适配、草稿迁移、发送时导出 items、前端测试重写；此提交后无引用入口时行为与改造前等价。
4. `refactor(chat): migrate composer to lexical extension api and commands`
   弃用 API 清理：`LexicalExtensionComposer` + `RichTextExtension`/`HistoryExtension`、去掉手写 `version`、引用操作收敛为自定义命令。
5. `feat(content): add selection quote entry and inline quote display`
   选区工具栏、批注确认/取消、右键项、`ContentEditor`/`ContentPanel` 接线、`MessageBubble` 折叠块、章节名称解析、`types.ts` 解析、i18n。
6. `docs(feat): sync quote-to-chat design with implementation`
   交互、批注确认语义、章节名称、hover 范围、提交路线与本实现对齐。
7. 收尾（如需要）：手测发现的边界修正。

引用 issue 用正文末尾的 `Refs #101`，不使用自动关闭关键字。

## 14. 风险与回退

| 风险 | 应对 |
|---|---|
| 版本冻结依赖纪律 | 旧渲染器集中放 legacy 文件，golden 测试锁输出；代码评审禁止改动已发布版本 |
| Lexical 在 WebKitGTK 的输入法/撤销 | 最大不确定项，必须真机手测；异常时先切前端展示方案，仍不行走回退 |
| 输入框改造回归面大 | 提交 3 保持行为等价独立验收，引用入口放提交 4 |
| 测试改写成本 | 序列化/解析/渲染用 headless 与 golden 兜底，DOM 行为靠手测 |
| 包体积增加 | 桌面应用可接受，Lexical 可 tree-shake |
| 注入截断导致 `search_replace` 只能匹配前缀 | AI 可用 `read` 读完整文件；审批 diff 展示真实改动；截断说明明确告知字数 |
| 章节名称依赖章节列表缓存 | 缓存缺失时回退文件路径；章节列表加载后下一次渲染更新为章节名称 |

回退路径（保留结构化与渲染器，只换输入框渲染层）：

- `ChatRichInput` 退回受控 `<textarea>`，引用改为 textarea 上方 chip 行；
- `user_context`、渲染器、编辑器入口、回显组件全部保留，只替换发送前的编辑体验；
- 影响面集中在 `ChatInput` 与 `composer/` 目录。

## 15. 本轮不做

- skill 迁移实现：新增 `skill` 类型、迁走 `resolveSlashCommand` 的渲染、去掉隐藏消息写入（旧数据不迁移）。
- 编辑器内批注高亮、侧栏批注列表、批注状态流转。
- 基于批注的 MCP 工具（`list_annotations` 等）。
- 预览视图（Markdown 渲染层）选文字引用。
- 引用块内直接编辑原文片段。
