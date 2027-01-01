import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

const THEME_ATTR = "data-theme";
const PALETTE_ATTR = "data-palette";

// 用户可选三态：auto 由系统偏好解析后才落到 DOM，DOM 上只存在 light/dark。
const THEMES = ["light", "dark", "auto"] as const;
export type ThemePreference = (typeof THEMES)[number];

// 实际写在 <html data-theme> 上的值。
export type ResolvedTheme = "light" | "dark";

const PALETTES = ["classic", "paper"] as const;
export type Palette = (typeof PALETTES)[number];

const PERSIST_VERSION = 1;

// 顶栏按钮的循环顺序：浅色 → 深色 → 跟随系统 → 浅色
const NEXT: Record<ThemePreference, ThemePreference> = {
  light: "dark",
  dark: "auto",
  auto: "light",
};

function isTheme(v: unknown): v is ThemePreference {
  return typeof v === "string" && THEMES.includes(v as ThemePreference);
}

function isPalette(v: unknown): v is Palette {
  return typeof v === "string" && PALETTES.includes(v as Palette);
}

// jsdom 与部分 WebView 不实现 matchMedia，缺失时 auto 一律解析为浅色。
const media =
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref !== "auto") return pref;
  return media?.matches ? "dark" : "light";
}

function applyAppearance(pref: ThemePreference, palette: Palette) {
  const root = document.documentElement;
  root.setAttribute(THEME_ATTR, resolveTheme(pref));
  root.setAttribute(PALETTE_ATTR, palette);
}

interface ThemeState {
  theme: ThemePreference;
  palette: Palette;
  setTheme: (t: ThemePreference) => void;
  setPalette: (p: Palette) => void;
  toggle: () => void;
}

// 7.1：useTheme 迁移到 zustand store + persist。原 MutationObserver 跨组件同步 hack 删除
// （store 单一数据源天然跨组件同步）。
// v1.11.0：主题拆成「明暗 × 配色」两个正交维度。theme 增加 auto（跟随系统），
// palette 新增（classic 保留原纯灰蓝观感，paper 为暖纸墨青）。
// 新增用户默认 auto + paper；老用户只有 theme 字段，迁移时补 palette 默认值。
export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: "auto",
      palette: "paper",
      setTheme: (t) => {
        applyAppearance(t, get().palette);
        set({ theme: t });
      },
      setPalette: (p) => {
        applyAppearance(get().theme, p);
        set({ palette: p });
      },
      toggle: () => {
        const next = NEXT[get().theme];
        applyAppearance(next, get().palette);
        set({ theme: next });
      },
    }),
    {
      name: "goink-theme",
      version: PERSIST_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ theme: s.theme, palette: s.palette }),
      // v0 只有 theme；palette 缺失时补 paper，theme 缺失或非法时回落 auto。
      migrate: (persisted) => {
        const prev = (persisted ?? {}) as Partial<ThemeState>;
        return {
          theme: isTheme(prev.theme) ? prev.theme : "auto",
          palette: isPalette(prev.palette) ? prev.palette : "paper",
        } as ThemeState;
      },
      onRehydrateStorage: () => (state) => {
        // 读到非法值时在 DOM 上用兜底值，store 内的值待下次 set 修正即可。
        applyAppearance(
          isTheme(state?.theme) ? state.theme : "auto",
          isPalette(state?.palette) ? state.palette : "paper",
        );
      },
    },
  ),
);

// 持久化在同步 storage 上于模块求值期间完成，这里再应用一次兜底无存储数据的首次启动。
applyAppearance(
  useThemeStore.getState().theme,
  useThemeStore.getState().palette,
);

// 跟随系统时，系统偏好变化需要立刻反映到 DOM，而不用等用户下一次操作。
media?.addEventListener("change", () => {
  const { theme, palette } = useThemeStore.getState();
  if (theme === "auto") applyAppearance(theme, palette);
});
