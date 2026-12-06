import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const runtime = vi.hoisted(() => ({
  setText: vi.fn<(text: string) => Promise<boolean>>(),
  getText: vi.fn<() => Promise<string>>(),
}));

vi.mock("@/lib/wailsjs/runtime/runtime", () => ({
  ClipboardSetText: runtime.setText,
  ClipboardGetText: runtime.getText,
}));

import { readClipboardText, writeClipboardText } from "./clipboard";

const writeText = vi.fn<(text: string) => Promise<void>>();
const readText = vi.fn<() => Promise<string>>();

function setWindowRuntime(value: unknown) {
  (window as unknown as { runtime?: unknown }).runtime = value;
}

describe("editor context menu clipboard", () => {
  beforeEach(() => {
    runtime.setText.mockReset();
    runtime.getText.mockReset();
    writeText.mockReset();
    readText.mockReset();
    setWindowRuntime({});
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText, readText },
    });
  });

  afterEach(() => {
    delete (window as unknown as { runtime?: unknown }).runtime;
  });

  it("prefers the Wails clipboard", async () => {
    runtime.setText.mockResolvedValue(true);
    await expect(writeClipboardText("正文")).resolves.toBe(true);
    expect(runtime.setText).toHaveBeenCalledWith("正文");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("falls back to the browser clipboard when Wails fails", async () => {
    runtime.setText.mockRejectedValue(new Error("no runtime"));
    await expect(writeClipboardText("正文")).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("正文");
  });

  it("falls back to the browser clipboard when Wails reports failure", async () => {
    runtime.setText.mockResolvedValue(false);
    await expect(writeClipboardText("正文")).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("正文");
  });

  it("reads through the Wails clipboard", async () => {
    runtime.getText.mockResolvedValue("粘贴内容");
    await expect(readClipboardText()).resolves.toBe("粘贴内容");
    expect(readText).not.toHaveBeenCalled();
  });

  it("returns null when no clipboard channel is available", async () => {
    runtime.getText.mockRejectedValue(new Error("no runtime"));
    readText.mockRejectedValue(new Error("denied"));
    await expect(readClipboardText()).resolves.toBeNull();
  });
});
