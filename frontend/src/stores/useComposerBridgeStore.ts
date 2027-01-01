import { create } from "zustand";
import type { QuoteData } from "@/components/chat/composer/types";

// ComposerBridgeHandler 由聊天输入框注册，编辑器侧只通过 store 投递，
// 不直接依赖 Lexical 或输入框组件。
export interface ComposerBridgeHandler {
  insertQuote(data: QuoteData): void;
  updateQuoteNote(id: string, note: string): void;
}

interface ComposerBridgeState {
  handler: ComposerBridgeHandler | null;
  queue: QuoteData[];
  setHandler: (handler: ComposerBridgeHandler | null) => void;
  push: (quote: QuoteData) => void;
  updateNote: (id: string, note: string) => void;
}

// 输入框尚未挂载时引用先入队，挂载后由 setHandler 统一 flush。
export const useComposerBridgeStore = create<ComposerBridgeState>(
  (set, get) => ({
    handler: null,
    queue: [],
    setHandler: (handler) => {
      const queue = get().queue;
      set({ handler, queue: [] });
      if (handler) {
        for (const quote of queue) handler.insertQuote(quote);
      }
    },
    push: (quote) => {
      const { handler, queue } = get();
      if (handler) {
        handler.insertQuote(quote);
        return;
      }
      set({ queue: [...queue, quote] });
    },
    updateNote: (id, note) => {
      get().handler?.updateQuoteNote(id, note);
    },
  }),
);
