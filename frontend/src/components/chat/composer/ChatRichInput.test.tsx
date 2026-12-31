import { createRef } from "react";
import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ChatRichInput from "./ChatRichInput";
import type { ComposerHandle } from "./types";

function renderComposer() {
  const ref = createRef<ComposerHandle>();
  render(
    <ChatRichInput
      ref={ref}
      placeholder="message"
      disabled={false}
      onChange={vi.fn()}
      onSubmit={vi.fn()}
      onPasteImages={vi.fn()}
      onKeyCommand={() => false}
    />,
  );
  return ref;
}

describe("ChatRichInput", () => {
  it("sets and reads plain text through the composer handle", async () => {
    const ref = renderComposer();
    expect(ref.current).not.toBeNull();
    expect(document.querySelector('[contenteditable="true"]')).not.toBeNull();

    await act(async () => ref.current?.setText("你好"));
    expect(ref.current?.getText()).toBe("你好");
    expect(ref.current?.isEmpty()).toBe(false);
  });

  it("inserts quote nodes and updates their note", async () => {
    const ref = renderComposer();
    await act(async () =>
      ref.current?.insertQuote({
        id: "q_1",
        path: "chapters/012.md",
        line_start: 45,
        line_end: 47,
        quote: "他慢慢地走过去",
      }),
    );
    expect(ref.current?.getQuotes()).toHaveLength(1);

    await act(async () => ref.current?.updateQuoteNote("q_1", "太拖沓"));
    expect(ref.current?.getQuotes()[0]?.note).toBe("太拖沓");
  });

  it("clears the editor and keeps the placeholder state empty", async () => {
    const ref = renderComposer();
    await act(async () => ref.current?.setText("待发送"));
    await act(async () => ref.current?.clear());
    expect(ref.current?.isEmpty()).toBe(true);
    expect(ref.current?.getText()).toBe("");
  });
});
