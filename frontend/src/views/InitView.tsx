import { useState, useEffect } from "react";
import { GetPlatform, Initialize } from "@/lib/wailsjs/go/app/App";
import {
  useThemeStore,
  type ResolvedTheme,
  resolveTheme,
} from "@/stores/useThemeStore";
import { Button } from "@/components/ui/button";
import { Sun, Moon, Languages } from "lucide-react";
import Logo from "@/components/Logo";
import { useTranslation } from "react-i18next";

// 预览缩略图取 paper 配色的色值（默认配色），保证与用户首次进入后的实际观感一致。
function ThemePreview({ theme }: { theme: ResolvedTheme }) {
  const isLight = theme === "light";
  const mockupBg = isLight ? "#f2eee7" : "#121416";
  const sidebarBg = isLight ? "#f8f5ef" : "#171a1c";
  const line1 = isLight ? "#e2dbcf" : "#2c3033";
  const line2 = isLight ? "#d3cab9" : "#383d40";
  const accent = isLight ? "#2c5a5e" : "#83b7bb";

  return (
    <div
      className="rounded-lg p-2 mb-3 border border-border"
      style={{ backgroundColor: mockupBg }}
    >
      <div className="flex gap-2">
        <div
          className="w-6 h-14 rounded-sm flex flex-col gap-1 p-1"
          style={{ backgroundColor: sidebarBg }}
        >
          <div
            className="w-4 h-1 rounded-sm"
            style={{ backgroundColor: accent }}
          />
          <div
            className="w-3 h-1 rounded-sm mt-0.5"
            style={{ backgroundColor: line1 }}
          />
          <div
            className="w-3 h-1 rounded-sm"
            style={{ backgroundColor: line1 }}
          />
        </div>
        <div className="flex-1 flex flex-col gap-1.5 pt-1">
          <div
            className="h-1.5 w-3/4 rounded-sm"
            style={{ backgroundColor: line1 }}
          />
          <div
            className="h-1.5 w-1/2 rounded-sm"
            style={{ backgroundColor: line2 }}
          />
          <div
            className="h-1.5 w-2/3 rounded-sm"
            style={{ backgroundColor: line2 }}
          />
          <div className="flex gap-1 mt-1">
            <div
              className="h-2 w-11 rounded-sm"
              style={{ backgroundColor: accent, opacity: 0.85 }}
            />
            <div
              className="h-2 w-7 rounded-sm border"
              style={{ borderColor: line1, backgroundColor: "transparent" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

interface Props {
  /** 后端上一次初始化失败的文本（来自 startup:state 快照）；无错时为空串。 */
  error?: string;
}

export default function InitView({ error: startupError }: Props) {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useThemeStore();

  // 启动引导只提供明确的浅色 / 深色两选；「跟随系统」属于进阶选项，放在设置里。
  const THEME_OPTIONS: {
    key: ResolvedTheme;
    icon: React.ReactNode;
    label: string;
  }[] = [
    {
      key: "light",
      icon: <Sun className="w-5 h-5" />,
      label: t("init.lightMode"),
    },
    {
      key: "dark",
      icon: <Moon className="w-5 h-5" />,
      label: t("init.darkMode"),
    },
  ];
  // store 里可能是 auto，这里取解析后的实际明暗作为初始选中项。
  const [selectedTheme, setSelectedTheme] = useState<ResolvedTheme>(
    resolveTheme(theme),
  );
  const [selectedLang, setSelectedLang] = useState(i18n.language);
  const [dataDir, setDataDir] = useState("");
  const [error, setError] = useState("");
  const [initializing, setInitializing] = useState(false);

  useEffect(() => {
    GetPlatform().then((info) => {
      if (info.defaultPath) setDataDir(info.defaultPath as string);
    });
  }, []);

  function handleThemeSelect(t: ResolvedTheme) {
    setSelectedTheme(t);
    setTheme(t);
  }

  async function handleInit() {
    setError("");
    setInitializing(true);
    try {
      await Initialize(dataDir);
    } catch (e) {
      setError(String(e));
      setInitializing(false);
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-full max-w-lg mx-auto px-8 py-12 text-center">
        <Logo className="h-16 w-16 mx-auto mb-8" />

        <h1 className="text-3xl font-semibold tracking-tight mb-3">
          {t("init.welcome")}
        </h1>

        <p className="text-base text-muted-foreground mb-8">
          {t("init.subtitle")}
        </p>

        {/* 主题选择 */}
        <div className="mb-8">
          <p className="text-sm text-muted-foreground mb-3">
            {t("init.chooseTheme")}
          </p>
          <div className="grid grid-cols-2 gap-3">
            {THEME_OPTIONS.map((opt) => {
              const selected = selectedTheme === opt.key;
              return (
                <button
                  key={opt.key}
                  onClick={() => handleThemeSelect(opt.key)}
                  className={`
                    relative rounded-xl border-2 p-3 text-left transition-all cursor-pointer
                    ${
                      selected
                        ? "border-primary ring-2 ring-primary/20"
                        : "border-border hover:border-muted-foreground/50 hover:-translate-y-0.5 hover:shadow-md"
                    }
                  `}
                >
                  <ThemePreview theme={opt.key} />
                  <div className="flex items-center gap-2">
                    <span
                      className={
                        selected ? "text-primary" : "text-muted-foreground"
                      }
                    >
                      {opt.icon}
                    </span>
                    <span className="text-sm font-medium">{opt.label}</span>
                    {selected && (
                      <span className="ml-auto w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-background" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 语言选择 */}
        <div className="mb-8">
          <p className="text-sm text-muted-foreground mb-3">
            {t("init.chooseLanguage")}
          </p>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                { key: "zh-CN", label: "中文", desc: "简体中文" },
                { key: "en", label: "English", desc: "English" },
              ] as const
            ).map((opt) => {
              const selected =
                selectedLang === opt.key ||
                (opt.key === "zh-CN" && selectedLang.startsWith("zh"));
              return (
                <button
                  key={opt.key}
                  onClick={() => {
                    setSelectedLang(opt.key);
                    i18n.changeLanguage(opt.key);
                  }}
                  className={`
                    rounded-xl border-2 p-3 text-left transition-all cursor-pointer
                    ${
                      selected
                        ? "border-primary ring-2 ring-primary/20"
                        : "border-border hover:border-muted-foreground/50 hover:-translate-y-0.5 hover:shadow-md"
                    }
                  `}
                >
                  <div className="flex items-center gap-2.5">
                    <Languages
                      className={`w-5 h-5 ${selected ? "text-primary" : "text-muted-foreground"}`}
                    />
                    <div>
                      <div className="text-sm font-medium">{opt.label}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {opt.desc}
                      </div>
                    </div>
                    {selected && (
                      <span className="ml-auto w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-background" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-muted/40 rounded-lg px-5 py-4 mb-3 text-left">
          <p className="text-xs text-muted-foreground mb-1">
            {t("init.dataDirHint")}
          </p>
          <p className="text-sm font-mono break-all">
            {dataDir || t("init.loading")}
          </p>
        </div>

        <p className="text-xs text-muted-foreground mb-10">
          {t("init.backupNote")}
        </p>

        {/* 本地 error 是本次点击的直接结果（如 beginInitialization 被拒），比快照里的旧
            失败文本更新鲜，故优先；快照那路负责跨「组件被卸载重挂」保留上次失败原因。 */}
        {(error || startupError) && (
          <p className="text-sm text-destructive mb-6">
            {error || startupError}
          </p>
        )}

        <Button
          size="lg"
          className="w-full"
          onClick={handleInit}
          disabled={!dataDir || initializing}
        >
          {initializing ? t("init.initializing") : t("init.start")}
        </Button>
      </div>
    </div>
  );
}
