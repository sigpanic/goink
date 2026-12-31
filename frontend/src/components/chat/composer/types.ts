// 聊天输入框与后端共享的结构化上下文类型。
// 与 Go 端 internal/usercontext 的 user_context.items 对应。

export interface QuoteData {
  id: string;
  path: string;
  line_start: number;
  line_end: number;
  quote: string;
  note?: string;
}

export interface ComposerContext {
  items: Array<{ type: "quote"; data: QuoteData }>;
}

// ComposerHandle 是 ChatInput 操作富文本输入框的命令式接口。
export interface ComposerHandle {
  getText(): string;
  getQuotes(): QuoteData[];
  getState(): unknown;
  isEmpty(): boolean;
  clear(): void;
  focus(): void;
  setText(text: string): void;
  setDocFromText(text: string): void;
  setDocFromState(state: unknown): void;
  insertQuote(data: QuoteData): void;
  updateQuoteNote(id: string, note: string): void;
}
