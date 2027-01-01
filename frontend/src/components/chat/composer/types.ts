// 聊天输入框与后端共享的结构化上下文类型。
// 与 Go 端 internal/usercontext 的 user_context.items 对应。

export interface QuoteData {
  id: string;
  // index 是引用在本条消息内的编号，与正文占位 [引用#N] 一致；
  // 插入时由输入框分配，删除中间引用不重排。
  index?: number;
  path: string;
  line_start: number;
  line_end: number;
  quote: string;
  note?: string;
}

export interface SkillData {
  name: string;
  mode: string;
  path: string;
  content: string;
}

// ComposerItem 是一条待发送的上下文项，offset 是占位在 content 中的起始码点。
// 后端按 content[offset:offset+len(placeholder)] 校验占位一致，再交给渲染器。
export type ComposerItem =
  | { type: "quote"; offset: number; placeholder: string; data: QuoteData }
  | { type: "skill"; offset: number; placeholder: string; data: SkillData };

// ComposerDoc 是输入框导出的正文与上下文项，text 已去掉尾部空行。
export interface ComposerDoc {
  text: string;
  items: ComposerItem[];
}

// ComposerHandle 是 ChatInput 操作富文本输入框的命令式接口。
export interface ComposerHandle {
  getDoc(): ComposerDoc;
  getState(): unknown;
  isEmpty(): boolean;
  clear(): void;
  focus(): void;
  setText(text: string): void;
  setDocFromText(text: string): void;
  setDocFromState(state: unknown): void;
  insertQuote(data: QuoteData): void;
  insertSkill(data: SkillData): void;
  updateQuoteNote(id: string, note: string): void;
}
