import { useCallback, useEffect } from "react";
import { getLoadedMonaco } from "@/lib/monaco";
import { resolveTheme, useThemeStore } from "@/stores/useThemeStore";
import { defineMonacoTheme, monacoThemeName } from "./monacoTheme";

type MonacoRuntime = typeof import("monaco-editor");

interface MonacoTheme {
  /** 传给 Monaco 的主题名，随配色与明暗变化。 */
  themeName: string;
  /** 在编辑器创建前注册主题，覆盖首帧挂载时主题尚未定义的窗口期。 */
  beforeMount: (monaco: MonacoRuntime) => void;
}

export function useMonacoTheme(): MonacoTheme {
  const preference = useThemeStore((s) => s.theme);
  const palette = useThemeStore((s) => s.palette);
  const theme = resolveTheme(preference);

  const beforeMount = useCallback(
    (monaco: MonacoRuntime) => {
      defineMonacoTheme(monaco, palette, theme);
    },
    [palette, theme],
  );

  // 切换配色或明暗时，新主题必须在 Monaco 的 setTheme 之前注册好。
  // Monaco 遇到未注册的主题名不会报错，而是静默回退到浅色主题，
  // 所以这里不能等到 effect：React 对点击这类离散事件会在 commit 后同步
  // flush 被动 effect，而 @monaco-editor/react 正是在那里调 setTheme。
  // 改成订阅 store——zustand 的 set 是同步的，订阅回调在 set 内执行完，
  // 一定早于重渲染后触发的 setTheme。
  useEffect(() => {
    return useThemeStore.subscribe((state) => {
      const monaco = getLoadedMonaco();
      // 尚未加载时无需处理：加载完成后 beforeMount 会注册当前主题。
      if (!monaco) return;
      defineMonacoTheme(monaco, state.palette, resolveTheme(state.theme));
    });
  }, []);

  return { themeName: monacoThemeName(palette, theme), beforeMount };
}
