import { createCommand } from "lexical";
import type { QuoteData, SkillData } from "./types";

// 外部组件通过 dispatchCommand 修改编辑器，真实变更逻辑留在 EditorBridge 内，
// 避免把 editor.update 散落到各个调用方。
export const INSERT_QUOTE_COMMAND = createCommand<QuoteData>(
  "GOINK_INSERT_QUOTE_COMMAND",
);

// INSERT_SKILL_COMMAND 同时负责删掉光标前的 /query 文本并插入技能节点，
// 保证「菜单里选的命令」和「输入框里留下的文本」不会各说各话。
export const INSERT_SKILL_COMMAND = createCommand<SkillData>(
  "GOINK_INSERT_SKILL_COMMAND",
);

export const UPDATE_QUOTE_NOTE_COMMAND = createCommand<{
  id: string;
  note: string;
}>("GOINK_UPDATE_QUOTE_NOTE_COMMAND");

export const SET_COMPOSER_TEXT_COMMAND = createCommand<string>(
  "GOINK_SET_COMPOSER_TEXT_COMMAND",
);
