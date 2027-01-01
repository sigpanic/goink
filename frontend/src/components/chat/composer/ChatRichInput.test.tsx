import { createRef } from "react";
import { act, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import ChatRichInput from "./ChatRichInput";
import type { ComposerHandle } from "./types";

// 引用块会读章节列表缓存来解析显示名；测试里固定返回章节标题。
vi.mock("@/components/content/fileDescription", () => ({
  cachedFileDescription: () => ({ title: "第 3 章 转折" }),
}));

function renderComposer() {
  const ref = createRef<ComposerHandle>();
  const onChange = vi.fn();
  const onSlashQuery = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ChatRichInput
        ref={ref}
        novelId={7}
        placeholder="message"
        disabled={false}
        onChange={onChange}
        onSlashQuery={onSlashQuery}
        onSubmit={vi.fn()}
        onPasteImages={vi.fn()}
        onKeyCommand={() => false}
      />
    </QueryClientProvider>,
  );
  return { ref, onChange, onSlashQuery };
}

describe("ChatRichInput", () => {
  it("sets and reads plain text through the composer handle", async () => {
    const { ref } = renderComposer();
    expect(ref.current).not.toBeNull();
    expect(document.querySelector('[contenteditable="true"]')).not.toBeNull();

    await act(async () => ref.current?.setText("你好"));
    expect(ref.current?.getDoc().text).toBe("你好");
    expect(ref.current?.isEmpty()).toBe(false);
  });

  it("inserts quote nodes, numbers them and updates their note", async () => {
    const { ref } = renderComposer();
    await act(async () =>
      ref.current?.insertQuote({
        id: "q_1",
        path: "chapters/012.md",
        line_start: 45,
        line_end: 47,
        quote: "他慢慢地走过去",
      }),
    );
    const first = ref.current?.getDoc();
    expect(first?.items).toHaveLength(1);
    expect(first?.items[0]).toMatchObject({
      type: "quote",
      offset: 0,
      placeholder: "[引用#1]",
    });
    expect(first?.text).toBe("[引用#1]");
    expect(screen.getByText(/第 3 章 转折/)).toBeInTheDocument();

    // 删除中间引用不重排，下一条从最大编号 +1 继续。
    await act(async () =>
      ref.current?.insertQuote({
        id: "q_2",
        path: "chapters/013.md",
        line_start: 1,
        line_end: 1,
        quote: "第二处引用",
      }),
    );
    const second = ref.current?.getDoc();
    expect(second?.items[1]).toMatchObject({ placeholder: "[引用#2]" });

    await act(async () => ref.current?.updateQuoteNote("q_1", "太拖沓"));
    const noted = ref.current?.getDoc().items[0];
    expect(noted?.type === "quote" ? noted.data.note : undefined).toBe(
      "太拖沓",
    );
  });

  it("inserts skill nodes with a placeholder and carries its data", async () => {
    const { ref } = renderComposer();
    await act(async () =>
      ref.current?.insertSkill({
        name: "style",
        mode: "manual",
        path: "~/.goink/skills/style.md",
        content: "---\nname: style\n---\n正文",
      }),
    );
    const doc = ref.current?.getDoc();
    expect(doc?.text).toBe("[skill style]");
    expect(doc?.items).toEqual([
      {
        type: "skill",
        offset: 0,
        placeholder: "[skill style]",
        data: {
          name: "style",
          mode: "manual",
          path: "~/.goink/skills/style.md",
          content: "---\nname: style\n---\n正文",
        },
      },
    ]);
  });

  it("clears the editor and keeps the placeholder state empty", async () => {
    const { ref } = renderComposer();
    await act(async () => ref.current?.setText("待发送"));
    await act(async () => ref.current?.clear());
    expect(ref.current?.isEmpty()).toBe(true);
    expect(ref.current?.getDoc().text).toBe("");
  });

  it("reports the slash query in front of the caret", async () => {
    const { ref, onSlashQuery } = renderComposer();
    await act(async () => ref.current?.setText("帮我 /sty"));
    expect(onSlashQuery).toHaveBeenLastCalledWith("sty");
  });

  it("drops the slash query when the chosen skill is inserted", async () => {
    const { ref } = renderComposer();
    // setText 会把光标停在末尾，等同于用户在 /style 后面选中了菜单命令。
    await act(async () => ref.current?.setText("帮我 /style"));
    await act(async () =>
      ref.current?.insertSkill({
        name: "style",
        mode: "manual",
        path: "~/.goink/skills/style.md",
        content: "正文",
      }),
    );
    expect(ref.current?.getDoc().text).toBe("帮我 [skill style]");
  });
});
