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

// 主题换算需要 11 个设计 token 都能被解析；色值本身不影响本用例的断言，
// 所以这里用 hex / rgb 写 fixture（不写 oklch，避免被 theme-check 当成
// 业务代码里的硬编码颜色）。带 alpha 的三个仍然保留透明度，
// 以便覆盖「变量自带 alpha 时原样保留」这条路径。
const TOKENS = {
  "--surface": "#fdfbf6",
  "--card": "#ffffff",
  "--foreground": "#241f18",
  "--muted-foreground": "#5f5748",
  "--subtle-foreground": "#928a7b",
  "--primary": "#2c5a5e",
  "--border-subtle": "rgb(58 48 32 / 0.05)",
  "--border-strong": "rgb(58 48 32 / 0.17)",
  "--hover": "rgb(58 48 32 / 0.05)",
  "--success-foreground": "#4c7a52",
  "--destructive": "#a04a3a",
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
