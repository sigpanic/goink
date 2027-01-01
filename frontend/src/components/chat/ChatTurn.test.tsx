import { beforeEach, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { session } from "@/lib/wailsjs/go/models";
import ChatTurn from "./ChatTurn";
import { emptySegment, rebuildTurns, type Turn } from "./types";

const fixture = vi.hoisted(() => ({
  copy: vi.fn(),
  toastError: vi.fn(),
}));
vi.mock("@/lib/wailsjs/runtime/runtime", () => ({
  ClipboardSetText: fixture.copy,
}));
vi.mock("@/utils/toast", () => ({ toastError: fixture.toastError }));
// 引用块显示名依赖章节缓存；测试里不加载真实章节数据。
vi.mock("@/components/content/fileDescription", () => ({
  cachedFileDescription: () => ({ title: "第 3 章 转折" }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  fixture.copy.mockResolvedValue(true);
});

vi.mock("@/components/Markdown", () => ({
  default: ({ content }: { content: string }) => <div>{content}</div>,
}));

vi.mock("./ChatImages", () => ({
  default: ({
    novelId,
    images,
  }: {
    novelId: number;
    images: { attachment_id: string }[];
  }) => (
    <div data-testid="images" data-novel-id={novelId}>
      {images.map((image) => image.attachment_id).join(",")}
    </div>
  ),
}));

function makeTurn(status: Turn["status"]): Turn {
  return {
    id: "turn_1",
    turnId: 1,
    userMessage: "检查章节",
    status,
    segments: [
      { ...emptySegment("intro"), content: "先读取章节。" },
      {
        ...emptySegment("read"),
        type: "tool",
        toolId: "call_read",
        toolName: "read",
        toolStatus: "completed",
        displayText: "查看第 14 章",
      },
      {
        ...emptySegment("answer"),
        content: "最终分析结果。",
        thinkingContent: "检查人物动机。",
        hasThinking: true,
        thinkingDone: true,
      },
    ],
  };
}

const callbacks = { novelId: 1, onApprove: vi.fn(), onReject: vi.fn() };

// 引用 chip 会通过 useQueryClient 读章节缓存，渲染带上下文的 turn 时需要 provider。
function renderTurn(turn: Turn) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ChatTurn turn={turn} {...callbacks} />
    </QueryClientProvider>,
  );
}

it("restores and displays an image-only user message", () => {
  const [turn] = rebuildTurns([
    {
      role: "user",
      content: "",
      turn_id: 1,
      agent_type: "main",
      extra_metadata: JSON.stringify({
        images: [{ attachment_id: "picture", variant: "standard-v1" }],
      }),
    },
  ] as session.Message[]);
  expect(turn.userImages).toEqual([
    { attachment_id: "picture", variant: "standard-v1" },
  ]);
  render(<ChatTurn turn={turn} {...callbacks} />);
  expect(screen.getByTestId("images")).toHaveTextContent("picture");
  expect(screen.getByTestId("images")).toHaveAttribute("data-novel-id", "1");
  expect(screen.queryByRole("button", { name: "chat.copyMessage" })).toBeNull();
});

it("copies only user Markdown and the final reply even with work history expanded", async () => {
  const turn = makeTurn("done");
  turn.userMessage = "**检查章节**\n\n保留原文。";
  render(<ChatTurn turn={turn} {...callbacks} />);
  fireEvent.click(screen.getByRole("button", { name: "chat.workHistory" }));
  const [userCopy, replyCopy] = screen.getAllByRole("button", {
    name: "chat.copyMessage",
  });
  expect(userCopy).toBeVisible();
  expect(replyCopy).toBeVisible();
  await act(async () => {
    fireEvent.click(userCopy);
  });
  expect(fixture.copy).toHaveBeenLastCalledWith(turn.userMessage);
  await act(async () => {
    fireEvent.click(replyCopy);
  });
  expect(fixture.copy).toHaveBeenLastCalledWith("最终分析结果。");
  expect(
    screen.getAllByRole("button", { name: "chat.messageCopied" }),
  ).toHaveLength(2);
  expect(fixture.copy).toHaveBeenCalledTimes(2);
});

it("enables copying a plain final reply only after completion", () => {
  const turn = makeTurn("streaming");
  turn.segments = [{ ...emptySegment("answer"), content: "直接回答。" }];
  const { rerender } = render(<ChatTurn turn={turn} {...callbacks} />);
  expect(
    screen.getAllByRole("button", { name: "chat.copyMessage" }),
  ).toHaveLength(1);
  rerender(<ChatTurn turn={{ ...turn, status: "done" }} {...callbacks} />);
  expect(
    screen.getAllByRole("button", { name: "chat.copyMessage" }),
  ).toHaveLength(2);
  rerender(
    <ChatTurn turn={{ ...turn, status: "user_stopped" }} {...callbacks} />,
  );
  expect(
    screen.getAllByRole("button", { name: "chat.copyMessage" }),
  ).toHaveLength(1);
});

it.each(["false", "rejected"])(
  "reports a %s clipboard failure and allows retry",
  async (result) => {
    if (result === "false") fixture.copy.mockResolvedValueOnce(false);
    else fixture.copy.mockRejectedValueOnce(new Error("clipboard failed"));
    const turn = makeTurn("done");
    turn.segments = [];
    render(<ChatTurn turn={turn} {...callbacks} />);
    const button = screen.getByRole("button", { name: "chat.copyMessage" });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(fixture.toastError).toHaveBeenCalledWith("chat.copyMessageFailed");
    expect(button).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "chat.messageCopied" }),
    ).toBeNull();
    await act(async () => {
      fireEvent.click(button);
    });
    expect(
      screen.getByRole("button", { name: "chat.messageCopied" }),
    ).toBeVisible();
  },
);

it("shows saved user and final reply times without adding history timestamps", () => {
  const userSentAt = "2026-11-01T12:00:00Z";
  const assistantSentAt = "2026-11-01T12:02:00Z";
  const [turn] = rebuildTurns([
    {
      role: "user",
      content: "问题",
      turn_id: 1,
      agent_type: "main",
      created_at: userSentAt,
    },
    {
      role: "assistant",
      content: "先检查",
      turn_id: 1,
      agent_type: "main",
      created_at: "2026-11-01T12:01:00Z",
    },
    {
      role: "assistant",
      content: "最终回答",
      turn_id: 1,
      agent_type: "main",
      created_at: assistantSentAt,
    },
  ] as session.Message[]);
  const { container } = render(<ChatTurn turn={turn} {...callbacks} />);
  fireEvent.click(screen.getByRole("button", { name: "chat.workHistory" }));
  expect(
    Array.from(container.querySelectorAll("time"), (time) => time.dateTime),
  ).toEqual([userSentAt, assistantSentAt]);
});

it("omits invalid timestamps while keeping the copy button", () => {
  const turn = { ...makeTurn("done"), userSentAt: "invalid", segments: [] };
  const { container } = render(<ChatTurn turn={turn} {...callbacks} />);
  expect(container.querySelector("time")).toBeNull();
  expect(
    screen.getByRole("button", { name: "chat.copyMessage" }),
  ).toBeVisible();
});

it.each([
  [new Date(2026, 10, 1, 10, 30), "10:30"],
  [new Date(2026, 9, 31, 23), "time.hoursAgo"],
  [new Date(2026, 9, 30, 12), "time.daysAgo"],
  [new Date(2026, 8, 2, 12), "time.monthsAgo"],
])(
  "formats the message time from %s and preserves its full hover time",
  (date, expected) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 1, 12));
    try {
      const sentAt = date.toISOString();
      const turn = { ...makeTurn("done"), userSentAt: sentAt, segments: [] };
      const { container, unmount } = render(
        <ChatTurn turn={turn} {...callbacks} />,
      );
      const time = container.querySelector("time");
      expect(time).toHaveTextContent(expected);
      expect(time).toHaveAttribute("datetime", sentAt);
      expect(time).toHaveAttribute("title", date.toLocaleString("zh-CN"));
      unmount();
    } finally {
      vi.useRealTimers();
    }
  },
);

it("collapses only on completion and keeps the final answer outside manually expandable history", () => {
  const { rerender } = render(
    <ChatTurn turn={makeTurn("streaming")} {...callbacks} />,
  );
  expect(screen.getByText("先读取章节。")).toBeVisible();
  expect(screen.getByText("查看第 14 章")).toBeVisible();
  expect(screen.getByText("最终分析结果。")).toBeVisible();
  expect(screen.queryByRole("button", { name: "chat.workHistory" })).toBeNull();

  rerender(<ChatTurn turn={makeTurn("done")} {...callbacks} />);
  const toggle = screen.getByRole("button", { name: "chat.workHistory" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.getByText("检查章节")).toBeVisible();
  expect(screen.getByText("先读取章节。")).not.toBeVisible();
  expect(screen.getByText("查看第 14 章")).not.toBeVisible();
  expect(
    screen.getByText("检查人物动机。", { selector: ".thinking-preview" }),
  ).not.toBeVisible();
  expect(screen.getAllByText("最终分析结果。")).toHaveLength(1);
  expect(screen.getByText("最终分析结果。")).toBeVisible();

  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByText("先读取章节。")).toBeVisible();
  expect(screen.getByText("查看第 14 章")).toBeVisible();
  expect(
    screen.getByText("检查人物动机。", { selector: ".thinking-preview" }),
  ).toBeVisible();
  rerender(<ChatTurn turn={makeTurn("done")} {...callbacks} />);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(screen.getAllByText("最终分析结果。")).toHaveLength(1);
  fireEvent.click(toggle);
  expect(screen.getByText("先读取章节。")).not.toBeVisible();
});

it.each(["error", "user_stopped", "system_interrupted"] as const)(
  "leaves the process and outcome visible for %s turns",
  (status) => {
    const { rerender } = render(
      <ChatTurn turn={makeTurn("streaming")} {...callbacks} />,
    );
    rerender(
      <ChatTurn
        turn={{ ...makeTurn(status), errorMessage: "本轮已中断" }}
        {...callbacks}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "chat.workHistory" }),
    ).toBeNull();
    expect(screen.getByText("先读取章节。")).toBeVisible();
    expect(screen.getByText("查看第 14 章")).toBeVisible();
    expect(screen.getByText("最终分析结果。")).toBeVisible();
    expect(screen.getByText("本轮已中断")).toBeVisible();
  },
);

it("defaults to collapsed after rebuilding a completed turn with opaque thinking from history", () => {
  const [turn] = rebuildTurns([
    { role: "user", content: "你好", turn_id: 1, agent_type: "main" },
    {
      role: "assistant",
      content: "你好！",
      has_thinking: true,
      turn_id: 1,
      agent_type: "main",
    },
  ] as session.Message[]);
  render(<ChatTurn turn={turn} {...callbacks} />);
  const toggle = screen.getByRole("button", { name: "chat.workHistory" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.getByText("你好！")).toBeVisible();
  expect(screen.queryByRole("status")).toBeNull();
  fireEvent.click(toggle);
  expect(screen.getByRole("status")).toHaveTextContent("chat.thinkingProcess");
});

it("keeps a tool-ending turn expanded rather than treating an earlier reply as the final answer", () => {
  const turn = makeTurn("done");
  turn.segments.pop();
  render(<ChatTurn turn={turn} {...callbacks} />);
  expect(screen.queryByRole("button", { name: "chat.workHistory" })).toBeNull();
  expect(screen.getByText("先读取章节。")).toBeVisible();
  expect(screen.getByText("查看第 14 章")).toBeVisible();
  expect(
    screen.getAllByRole("button", { name: "chat.copyMessage" }),
  ).toHaveLength(1);
});

it("does not add a history control for a plain answer or hide a thinking-only turn", () => {
  const turn = makeTurn("done");
  turn.segments = [{ ...emptySegment("plain"), content: "直接回答。" }];
  const { rerender } = render(<ChatTurn turn={turn} {...callbacks} />);
  expect(screen.queryByRole("button", { name: "chat.workHistory" })).toBeNull();
  expect(screen.getByText("直接回答。")).toBeVisible();

  turn.segments = [{ ...emptySegment("thought"), hasThinking: true }];
  rerender(<ChatTurn turn={turn} {...callbacks} />);
  expect(screen.queryByRole("button", { name: "chat.workHistory" })).toBeNull();
  expect(screen.getByRole("status")).toHaveTextContent("chat.thinkingProcess");
});

it("keeps manual compression turns visible", () => {
  render(
    <ChatTurn
      turn={{
        ...makeTurn("done"),
        userMessage: "",
        compressionOnly: true,
        segments: [
          {
            ...emptySegment("compression"),
            type: "compression",
            compressionPhase: "done",
          },
        ],
      }}
      {...callbacks}
    />,
  );
  expect(screen.queryByRole("button", { name: "chat.workHistory" })).toBeNull();
  expect(screen.getByText("chat.compressedContext")).toBeVisible();
});

const inlineQuote = {
  id: "q_1",
  index: 1,
  path: "chapters/012.md",
  line_start: 1,
  line_end: 1,
  quote: "原文",
} as const;

it("renders inline quote and skill chips at their recorded offsets", () => {
  const turn: Turn = {
    ...makeTurn("done"),
    userMessage: "把 [引用#1] 和 [skill style] 一起改",
    segments: [],
    userContext: [
      { type: "quote", offset: 2, placeholder: "[引用#1]", data: inlineQuote },
      {
        type: "skill",
        offset: 11,
        placeholder: "[skill style]",
        data: {
          name: "style",
          mode: "manual",
          path: "skills/style.md",
          content: "正文",
        },
      },
    ],
  };
  renderTurn(turn);
  // 占位被换成 chip，正文按原位置切开，前后文字都保留。
  expect(screen.queryByText(/\[引用#1\]/)).toBeNull();
  expect(screen.queryByText(/\[skill style\]/)).toBeNull();
  const body = document.querySelector(".whitespace-pre-wrap");
  expect(body?.textContent).toContain("把 ");
  expect(body?.textContent).toContain(" 和 ");
  expect(body?.textContent).toContain(" 一起改");
  expect(screen.getByText(/第 3 章 转折/)).toBeVisible();
  expect(screen.getByText("style")).toBeVisible();
});

it("falls back to chips above the text for items without offsets", () => {
  const turn: Turn = {
    ...makeTurn("done"),
    userMessage: "检查这一段",
    segments: [],
    userContext: [{ type: "quote", data: inlineQuote }],
  };
  renderTurn(turn);
  expect(screen.getByText(/第 3 章 转折/)).toBeVisible();
  expect(screen.getByText("检查这一段")).toBeVisible();
});

it("copies the placeholder text as-is and appends the quote body", async () => {
  const turn: Turn = {
    ...makeTurn("done"),
    userMessage: "把 [引用#1] 改一下",
    segments: [],
    userContext: [
      { type: "quote", offset: 2, placeholder: "[引用#1]", data: inlineQuote },
    ],
  };
  renderTurn(turn);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "chat.copyMessage" }));
  });
  const copied = fixture.copy.mock.calls[0][0] as string;
  expect(copied).toContain("把 [引用#1] 改一下");
  expect(copied).toContain("原文");
  expect(copied).not.toContain("skills/style.md");
});
