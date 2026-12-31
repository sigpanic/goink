import { createContext, useContext } from "react";

// 编辑器内的引用块由 Lexical 装饰节点渲染，拿不到 ChatInput 的 props，
// 通过 context 把当前小说 ID 传下去，用于把文件路径解析成章节名称。
export const QuoteNovelContext = createContext<number | undefined>(undefined);

export function useQuoteNovelId(): number | undefined {
  return useContext(QuoteNovelContext);
}
