import { formatHex, formatHex8, parse, type Color } from "culori";
import type { editor } from "monaco-editor";
import type { MonacoRuntime } from "@/lib/monaco";
import type { Palette, ResolvedTheme } from "@/stores/useThemeStore";

// Monaco 的 IColors 只接受 #RRGGBB / #RRGGBBAA，不接受 oklch()/rgba()。
// 因此这里在运行时读取 CSS 变量，用 culori 换算成 hex 再交给官方 defineTheme，
// 而不是在 TS 里维护第二份色表——配色改动只需要动 styles/theme-*.css。

// 变量与编辑器里的视觉角色一一对应，新增颜色时在这里登记即可。
const TOKENS = {
  // 纸张：正文底色，与写作区容器同色
  surface: "--surface",
  // 浮起层：提示框、悬停卡片
  card: "--card",
  ink: "--foreground",
  ink2: "--muted-foreground",
  ink3: "--subtle-foreground",
  primary: "--primary",
  lineSoft: "--border-subtle",
  lineStrong: "--border-strong",
  hover: "--hover",
  success: "--success-foreground",
  danger: "--destructive",
} as const;

type TokenName = keyof typeof TOKENS;
type Tokens = Record<TokenName, string>;

function readTokens(): Tokens {
  const style = getComputedStyle(document.documentElement);
  const values = {} as Tokens;
  for (const name of Object.keys(TOKENS) as TokenName[]) {
    const raw = style.getPropertyValue(TOKENS[name]).trim();
    // 变量缺失属于样式表加载或改名错误，直接抛出比让编辑器悄悄变色更容易定位。
    if (!raw) throw new Error(`主题变量 ${TOKENS[name]} 为空`);
    values[name] = raw;
  }
  return values;
}

function parseToken(value: string): Color {
  const color = parse(value);
  if (!color) throw new Error(`无法解析主题色: ${value}`);
  return color;
}

/** 原样输出变量颜色，保留它自带的透明度。 */
function token(value: string): string {
  const color = parseToken(value);
  return color.alpha === undefined || color.alpha >= 1
    ? formatHex(color)
    : formatHex8(color);
}

/** 在纯色之上叠一层透明度，用于选区、光标光晕这类派生色。 */
function tint(value: string, alpha: number): string {
  return formatHex8({ ...parseToken(value), alpha });
}

// defineTheme 的签名缓存：同一组配色 + 明暗只换算一次。
// 主题名本身带配色与明暗，名字一变 @monaco-editor/react 内部就会 setTheme，
// 所以这里不需要额外调用 editor.setTheme。
let appliedSignature: string | undefined;

export function monacoThemeName(
  palette: Palette,
  theme: ResolvedTheme,
): string {
  return `goink-${palette}-${theme}`;
}

function buildTheme(theme: ResolvedTheme): editor.IStandaloneThemeData {
  const v = readTokens();
  const surface = token(v.surface);
  const ink = token(v.ink);
  const ink2 = token(v.ink2);
  const ink3 = token(v.ink3);
  const primary = token(v.primary);
  const lineSoft = token(v.lineSoft);
  const lineStrong = token(v.lineStrong);

  return {
    base: theme === "dark" ? "vs-dark" : "vs",
    // 语法高亮沿用内置调色板，本期只对齐整体色面（背景、文字、行号、选区）。
    inherit: true,
    rules: [],
    colors: {
      "editor.background": surface,
      "editor.foreground": ink,
      "editorGutter.background": surface,

      // 行号三级：当前行退到二级文字，其余用三级文字压低存在感
      "editorLineNumber.foreground": ink3,
      "editorLineNumber.activeForeground": ink2,

      // 当前行只铺一层极淡底色，不再额外画边框
      "editor.lineHighlightBackground": token(v.hover),
      "editor.lineHighlightBorder": "#00000000",

      // 选区与光标跟随品牌色
      "editor.selectionBackground": tint(v.primary, 0.22),
      "editor.inactiveSelectionBackground": tint(v.primary, 0.12),
      "editor.selectionHighlightBackground": tint(v.primary, 0.1),
      "editor.wordHighlightBackground": tint(v.primary, 0.1),
      "editor.wordHighlightStrongBackground": tint(v.primary, 0.16),
      "editorCursor.foreground": primary,
      "editorBracketMatch.background": tint(v.primary, 0.1),
      "editorBracketMatch.border": lineStrong,

      "editor.findMatchBackground": tint(v.primary, 0.35),
      "editor.findMatchHighlightBackground": tint(v.primary, 0.18),

      // 正文场景不需要密集竖线，缩进参考线压到最淡
      "editorIndentGuide.background1": lineSoft,
      "editorIndentGuide.activeBackground1": lineStrong,
      "editorWhitespace.foreground": lineStrong,
      "editorRuler.foreground": lineSoft,
      "editorOverviewRuler.border": "#00000000",

      // 浮层用 raised 层观感
      "editorWidget.background": token(v.card),
      "editorWidget.foreground": ink,
      "editorWidget.border": lineStrong,
      "editorSuggestWidget.background": token(v.card),
      "editorSuggestWidget.border": lineStrong,
      "editorSuggestWidget.foreground": ink,
      "editorSuggestWidget.selectedBackground": tint(v.primary, 0.14),
      "editorSuggestWidget.highlightForeground": primary,
      "editorHoverWidget.background": token(v.card),
      "editorHoverWidget.border": lineStrong,

      // 滚动条：默认近乎隐形，悬停才浮出来
      "scrollbarSlider.background": tint(v.ink2, 0.16),
      "scrollbarSlider.hoverBackground": tint(v.ink2, 0.28),
      "scrollbarSlider.activeBackground": tint(v.ink2, 0.38),

      // diff 视图：新增/删除走状态色淡底
      "diffEditor.insertedTextBackground": tint(v.success, 0.14),
      "diffEditor.removedTextBackground": tint(v.danger, 0.12),
      "diffEditor.insertedLineBackground": tint(v.success, 0.07),
      "diffEditor.removedLineBackground": tint(v.danger, 0.06),
      "diffEditor.border": lineSoft,
      "diffEditorGutter.insertedLineBackground": tint(v.success, 0.1),
      "diffEditorGutter.removedLineBackground": tint(v.danger, 0.09),
    },
  };
}

/**
 * 把当前配色换算成 Monaco 主题并注册。可重复调用：
 * 同一组配色 + 明暗只换算一次，切换配色或明暗后才重新计算。
 */
export function defineMonacoTheme(
  monaco: MonacoRuntime,
  palette: Palette,
  theme: ResolvedTheme,
): string {
  const name = monacoThemeName(palette, theme);
  const signature = `${palette}:${theme}`;
  if (appliedSignature === signature) return name;
  monaco.editor.defineTheme(name, buildTheme(theme));
  appliedSignature = signature;
  return name;
}
