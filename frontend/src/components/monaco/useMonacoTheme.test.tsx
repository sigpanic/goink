import { useEffect } from "react";
import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EditorProps } from "@monaco-editor/react";
import MonacoEditor from "./MonacoEditor";
import { useThemeStore } from "@/stores/useThemeStore";

// 复现并守住一个容易回归的时序问题：Monaco 遇到未注册的主题名不报错，
// 而是静默回退到浅色主题。所以切换配色/明暗时必须先 defineTheme 再 setTheme。
const mocks = vi.hoisted(() => {
  const defined = new Set<string>();
  const unknown: string[] = [];
  const monaco = {
    editor: {
      defineTheme: (name: string) => {
        defined.add(name);
      },
      setTheme: (name: string) => {
        if (!defined.has(name)) unknown.push(name);
      },
    },
  };
  return { defined, unknown, monaco };
});

vi.mock("@/lib/monaco", () => ({
  getLoadedMonaco: () => mocks.monaco,
  ensureMonaco: () => Promise.resolve(mocks.monaco),
}));

// 按真实库的顺序模拟：先 beforeMount，再创建编辑器并 setTheme；
// 之后 theme 变化只调 setTheme。
vi.mock("@monaco-editor/react", () => ({
  default: function MockEditor(props: EditorProps) {
    useEffect(() => {
      props.beforeMount?.(mocks.monaco as never);
      mocks.monaco.editor.setTheme(props.theme ?? "light");
      props.onMount?.({} as never, mocks.monaco as never);
      // 只在挂载时执行一次，模拟真实库的创建流程
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    useEffect(() => {
      if (props.theme) mocks.monaco.editor.setTheme(props.theme);
    }, [props.theme]);
    return <div data-testid="editor" />;
  },
  DiffEditor: () => null,
}));

// 主题换算需要 11 个设计 token 都能被解析。这里用配色文件里的真实 oklch 写法，
// 让 fixture 与生产输入一致（含带 alpha 的三个，覆盖「变量自带 alpha 时原样保留」）。
const TOKENS = {
  "--surface": "oklch(0.988 0.007 88.6)",
  "--card": "oklch(1 0 0)",
  "--foreground": "oklch(0.243 0.015 76.2)",
  "--muted-foreground": "oklch(0.46 0.026 83.2)",
  "--subtle-foreground": "oklch(0.636 0.024 83.2)",
  "--primary": "oklch(0.437 0.051 202.9)",
  "--border-subtle": "oklch(0.315 0.03 79 / 0.05)",
  "--border-strong": "oklch(0.315 0.03 79 / 0.17)",
  "--hover": "oklch(0.315 0.03 79 / 0.05)",
  "--success-foreground": "oklch(0.535 0.08 147.5)",
  "--destructive": "oklch(0.515 0.118 32.1)",
};

describe("useMonacoTheme timing", () => {
  beforeEach(() => {
    for (const [key, value] of Object.entries(TOKENS)) {
      document.documentElement.style.setProperty(key, value);
    }
    useThemeStore.setState({ theme: "light", palette: "paper" });
  });

  // 注册结果有模块级签名缓存（避免重复换算），跨用例会互相影响，
  // 因此把挂载与三次切换串在同一个用例里，顺序覆盖全部四套组合。
  it("registers every theme before Monaco switches to it", async () => {
    const switchTo = async (run: () => void, name: string) => {
      act(run);
      await waitFor(() => expect(mocks.defined.has(name)).toBe(true));
      // Monaco 遇到未注册主题会静默回退到浅色，unknown 非空即代表已回退
      expect(mocks.unknown).toEqual([]);
    };

    render(<MonacoEditor value="正文" />);
    // 首帧由 beforeMount 注册
    await waitFor(() =>
      expect(mocks.defined.has("goink-paper-light")).toBe(true),
    );
    expect(mocks.unknown).toEqual([]);

    await switchTo(() => useThemeStore.getState().setTheme("dark"), "goink-paper-dark");
    await switchTo(
      () => useThemeStore.getState().setPalette("classic"),
      "goink-classic-dark",
    );
    await switchTo(() => useThemeStore.getState().setTheme("light"), "goink-classic-light");
  });
});
