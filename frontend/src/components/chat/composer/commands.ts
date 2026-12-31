import { createCommand } from "lexical";
import type { QuoteData } from "./types";

// 外部组件通过 dispatchCommand 修改编辑器，真实变更逻辑留在 EditorBridge 内，
// 避免把 editor.update 散落到各个调用方。
export const INSERT_QUOTE_COMMAND = createCommand<QuoteData>(
  "GOINK_INSERT_QUOTE_COMMAND",
);

export const UPDATE_QUOTE_NOTE_COMMAND = createCommand<{
  id: string;
  note: string;
}>("GOINK_UPDATE_QUOTE_NOTE_COMMAND");

export const SET_COMPOSER_TEXT_COMMAND = createCommand<string>(
  "GOINK_SET_COMPOSER_TEXT_COMMAND",
);
