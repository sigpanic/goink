import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  useThemeStore,
  resolveTheme,
  type Palette,
  type ThemePreference,
} from "@/stores/useThemeStore";

// 配色卡片的色板样本：canvas / primary / ink 三点，取该配色在当前明暗下的实际值。
const PALETTE_SWATCH: Record<
  Palette,
  Record<"light" | "dark", { canvas: string; primary: string; ink: string }>
> = {
  classic: {
    light: { canvas: "#f6f6f6", primary: "#2563eb", ink: "#252525" },
    dark: { canvas: "#282a2e", primary: "#5b8dd9", ink: "#dedde0" },
  },
  paper: {
    light: { canvas: "#f2eee7", primary: "#2c5a5e", ink: "#241f18" },
    dark: { canvas: "#121416", primary: "#83b7bb", ink: "#e9e3d7" },
  },
};

const PALETTES: Palette[] = ["paper", "classic"];

const MODE_OPTIONS: {
  key: ThemePreference;
  icon: React.ReactNode;
  labelKey: string;
}[] = [
  {
    key: "light",
    icon: <Sun className="w-3.5 h-3.5" />,
    labelKey: "settings.appearance.modeLight",
  },
  {
    key: "dark",
    icon: <Moon className="w-3.5 h-3.5" />,
    labelKey: "settings.appearance.modeDark",
  },
  {
    key: "auto",
    icon: <Monitor className="w-3.5 h-3.5" />,
    labelKey: "settings.appearance.modeAuto",
  },
];

export default function AppearanceTab() {
  const { t } = useTranslation();
  const theme = useThemeStore((s) => s.theme);
  const palette = useThemeStore((s) => s.palette);
  const setTheme = useThemeStore((s) => s.setTheme);
  const setPalette = useThemeStore((s) => s.setPalette);
  const resolved = resolveTheme(theme);

  return (
    <div className="flex-1 flex flex-col">
      <h3 className="text-sm font-medium mb-5">{t("settings.appearance.title")}</h3>

      <div className="space-y-2">
        <label className="text-xs font-medium text-muted-foreground">
          {t("settings.appearance.mode")}
        </label>
        <div className="inline-flex items-center gap-1 rounded-lg bg-muted/60 p-0.5">
          {MODE_OPTIONS.map((opt) => {
            const selected = theme === opt.key;
            return (
              <button
                key={opt.key}
                onClick={() => setTheme(opt.key)}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-xs transition-colors ${
                  selected
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.icon}
                {t(opt.labelKey)}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-muted-foreground">
          {t("settings.appearance.modeHint")}
        </p>
      </div>

      <div className="mt-7 space-y-2">
        <label className="text-xs font-medium text-muted-foreground">
          {t("settings.appearance.palette")}
        </label>
        <div className="grid grid-cols-2 gap-3 max-w-md">
          {PALETTES.map((id) => {
            const selected = palette === id;
            const swatch = PALETTE_SWATCH[id][resolved];
            return (
              <button
                key={id}
                onClick={() => setPalette(id)}
                className={`relative rounded-lg border p-3 text-left transition-colors ${
                  selected
                    ? "border-primary bg-primary-soft"
                    : "border-border hover:bg-muted/40"
                }`}
              >
                {selected && (
                  <Check className="absolute top-2.5 right-2.5 w-3.5 h-3.5 text-primary" />
                )}
                <div className="flex items-center gap-1.5 mb-2.5">
                  <span
                    className="w-4 h-4 rounded-full border border-border"
                    style={{ backgroundColor: swatch.canvas }}
                  />
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: swatch.primary }}
                  />
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: swatch.ink }}
                  />
                </div>
                <div className="text-xs font-medium">
                  {t(`settings.appearance.palette_${id}`)}
                </div>
                <div className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                  {t(`settings.appearance.palette_${id}Desc`)}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
