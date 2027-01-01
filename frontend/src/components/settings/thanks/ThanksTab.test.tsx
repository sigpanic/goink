import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MotionGlobalConfig } from "motion/react";
import type { thanks } from "@/lib/wailsjs/go/models";
import { GetThanksSponsors } from "@/lib/wailsjs/go/app/App";
import { BrowserOpenURL } from "@/lib/wailsjs/runtime/runtime";
import ThanksTab from "./ThanksTab";

vi.mock("@/lib/wailsjs/go/app/App", () => ({
  GetThanksSponsors: vi.fn(),
}));

vi.mock("@/lib/wailsjs/runtime/runtime", () => ({
  BrowserOpenURL: vi.fn(),
}));

// 与 JSON 真源一致：数组按时间升序，组件负责倒序展示。
function result(overrides: Partial<thanks.Result> = {}): thanks.Result {
  return {
    sponsors: [
      { name: "bob", url: "https://github.com/bob", date: "2026-10-01" },
      { anonymous: true, date: "2026-11-20" },
      { name: "alice", url: "https://github.com/alice", date: "2026-12-01" },
    ],
    source: "live",
    ...overrides,
  } as thanks.Result;
}

describe("ThanksTab", () => {
  beforeEach(() => {
    // 跳过 motion 的真实补间，避免动画在断言之后更新 state 触发 act 警告。
    MotionGlobalConfig.skipAnimations = true;
    vi.clearAllMocks();
    vi.mocked(GetThanksSponsors).mockResolvedValue(result());
  });

  afterEach(() => {
    MotionGlobalConfig.skipAnimations = false;
    vi.restoreAllMocks();
  });

  it("renders sponsors newest first with anonymous labels", async () => {
    render(<ThanksTab />);

    expect(await screen.findByText("@alice")).toBeInTheDocument();
    expect(screen.getByText("thanks.anonymous")).toBeInTheDocument();
    expect(GetThanksSponsors).toHaveBeenCalledWith(false);

    const cards = screen.getAllByTestId("thanks-sponsor");
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent("@alice");
    expect(cards[1]).toHaveTextContent("thanks.anonymous");
    expect(cards[2]).toHaveTextContent("@bob");
  });

  it("marks only the newest sponsor as new within the freshness window", async () => {
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-05T12:00:00"));

    render(<ThanksTab />);

    expect(await screen.findByText("@alice")).toBeInTheDocument();
    expect(screen.getAllByText("thanks.newBadge")).toHaveLength(1);
    expect(screen.getAllByTestId("thanks-sponsor")[0]).toHaveTextContent(
      "thanks.newBadge",
    );
  });

  it("does not mark an old list as new", async () => {
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2027-03-01T00:00:00"));

    render(<ThanksTab />);

    expect(await screen.findByText("@alice")).toBeInTheDocument();
    expect(screen.queryByText("thanks.newBadge")).not.toBeInTheDocument();
  });

  it("shows a degraded banner and retries with force refresh", async () => {
    vi.mocked(GetThanksSponsors).mockResolvedValue(
      result({ source: "bundled", warningCode: "githubapi.network" }),
    );

    render(<ThanksTab />);

    expect(
      await screen.findByText("thanks.warningNetwork"),
    ).toBeInTheDocument();
    expect(screen.getByText("thanks.sourceBundled")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByText("thanks.retry"));
    });
    expect(GetThanksSponsors).toHaveBeenLastCalledWith(true);
  });

  it("opens support and full-list links in the browser", async () => {
    render(<ThanksTab />);

    expect(await screen.findByText("@alice")).toBeInTheDocument();

    fireEvent.click(screen.getByText("thanks.support"));
    expect(BrowserOpenURL).toHaveBeenCalledWith(
      expect.stringContaining("README.md"),
    );

    fireEvent.click(screen.getByText("thanks.fullList"));
    expect(BrowserOpenURL).toHaveBeenCalledWith(
      expect.stringContaining("THANKS.md"),
    );
  });

  it("shows the failure banner when the binding rejects", async () => {
    vi.mocked(GetThanksSponsors).mockRejectedValue(new Error("boom"));

    render(<ThanksTab />);

    expect(await screen.findByText("thanks.loadFailed")).toBeInTheDocument();
  });
});
