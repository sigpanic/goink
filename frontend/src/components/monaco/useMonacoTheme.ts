import { useCallback, useLayoutEffect } from "react";
import { ensureMonaco } from "@/lib/monaco";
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

  // 已挂载的编辑器不会重走 beforeMount，切换配色时在这里补注册。
  // 用 layout effect 是为了让注册先于 @monaco-editor/react 更新 theme 的 effect 执行，
  // 否则 setTheme 会拿到一个尚未定义的主题名。
  useLayoutEffect(() => {
    void ensureMonaco().then((monaco) =>
      defineMonacoTheme(monaco, palette, theme),
    );
  }, [palette, theme]);

  return { themeName: monacoThemeName(palette, theme), beforeMount };
}
