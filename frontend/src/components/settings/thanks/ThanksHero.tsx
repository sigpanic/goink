import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { Heart } from "lucide-react";

interface Props {
  count: number;
  source: string;
}

// ThanksHero 展示致谢标题、人数与名单来源。
// 光晕与心跳是纯装饰（CSS），人数滚动用 motion 驱动 MotionValue，不触发 React 重渲染。
export default function ThanksHero({ count, source }: Props) {
  const { t } = useTranslation();
  const value = useMotionValue(0);
  const rounded = useTransform(value, (current) => Math.round(current));

  useEffect(() => {
    const controls = animate(value, count, { duration: 0.6 });
    return () => controls.stop();
  }, [count, value]);

  const sourceLabel =
    source === "cache"
      ? t("thanks.sourceCache")
      : source === "bundled"
        ? t("thanks.sourceBundled")
        : t("thanks.sourceLive");

  return (
    <header className="thanks-hero relative shrink-0 overflow-hidden rounded-xl border p-5">
      <span className="thanks-glow thanks-glow-a" aria-hidden="true" />
      <span className="thanks-glow thanks-glow-b" aria-hidden="true" />
      <div className="relative flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="thanks-heart-badge relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
            <Heart className="h-6 w-6" fill="currentColor" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{t("thanks.title")}</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {t("thanks.subtitle")}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <motion.span className="text-3xl font-semibold leading-none tabular-nums">
            {rounded}
          </motion.span>
          <div className="mt-1.5 text-[11px] text-muted-foreground">
            {t("thanks.count")}
          </div>
          <div className="mt-1 flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground">
            <span className="thanks-live-dot h-1.5 w-1.5 rounded-full" />
            {sourceLabel}
          </div>
        </div>
      </div>
    </header>
  );
}
