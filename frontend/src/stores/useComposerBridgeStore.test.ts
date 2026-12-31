import { beforeEach, expect, it, vi } from "vitest";
import { useComposerBridgeStore } from "./useComposerBridgeStore";
import type { QuoteData } from "@/components/chat/composer/types";

const quote: QuoteData = {
  id: "q_1",
  path: "chapters/012.md",
  line_start: 45,
  line_end: 47,
  quote: "他慢慢地走过去",
};

beforeEach(() => {
  useComposerBridgeStore.setState({ handler: null, queue: [] });
});

it("queues quotes until the composer registers a handler", () => {
  const handler = { insertQuote: vi.fn(), updateQuoteNote: vi.fn() };
  useComposerBridgeStore.getState().push(quote);
  expect(handler.insertQuote).not.toHaveBeenCalled();
  expect(useComposerBridgeStore.getState().queue).toHaveLength(1);

  useComposerBridgeStore.getState().setHandler(handler);
  expect(handler.insertQuote).toHaveBeenCalledWith(quote);
  expect(useComposerBridgeStore.getState().queue).toHaveLength(0);
});

it("forwards quote note updates to the composer handler", () => {
  const handler = { insertQuote: vi.fn(), updateQuoteNote: vi.fn() };
  useComposerBridgeStore.getState().setHandler(handler);
  useComposerBridgeStore.getState().updateNote("q_1", "太拖沓");
  expect(handler.updateQuoteNote).toHaveBeenCalledWith("q_1", "太拖沓");
});
