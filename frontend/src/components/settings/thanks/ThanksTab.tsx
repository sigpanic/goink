import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BrowserOpenURL } from "@/lib/wailsjs/runtime/runtime";
import type { thanks } from "@/lib/wailsjs/go/models";
import ThanksBanner from "./ThanksBanner";
import ThanksFooter from "./ThanksFooter";
import ThanksGrid from "./ThanksGrid";
import ThanksHero from "./ThanksHero";
import ThanksSphere from "./ThanksSphere";
import { useThanksSponsors } from "./useThanksSponsors";
import "./thanks.css";

// ThanksTab 是致谢页的容器：只负责组合数据、状态与布局，
// 球体渲染、网格形态、头部、提示条和底部工具各自独立。
export default function ThanksTab() {
  const { t } = useTranslation();
  const {
    sponsors,
    source,
    warningCode,
    loading,
    failed,
    newestFresh,
    reloadKey,
    refresh,
  } = useThanksSponsors();
  const reduceMotion = useReducedMotion();

  const warningText =
    warningCode === "githubapi.network"
      ? t("thanks.warningNetwork")
      : warningCode === "githubapi.rate_limited"
        ? t("thanks.warningRateLimited")
        : t("thanks.warningGeneric");

  const degraded = !loading && (warningCode !== "" || failed);

  const openSponsor = (sponsor: thanks.Sponsor) => {
    if (sponsor.url) BrowserOpenURL(sponsor.url);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ThanksHero count={sponsors.length} source={source} />

      {degraded && (
        <ThanksBanner
          text={failed ? t("thanks.loadFailed") : warningText}
          onRetry={refresh}
        />
      )}

      <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
        <AnimatePresence mode="wait" initial={false}>
          {loading ? (
            <motion.div
              key="skeleton"
              data-testid="thanks-skeleton"
              className="grid grid-cols-2 gap-2.5 xl:grid-cols-3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="h-[70px] animate-pulse rounded-xl bg-muted"
                />
              ))}
            </motion.div>
          ) : sponsors.length === 0 ? (
            <motion.p
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-10 text-center text-xs text-muted-foreground"
            >
              {t("thanks.empty")}
            </motion.p>
          ) : reduceMotion ? (
            <ThanksGrid
              key={`grid-${reloadKey}`}
              sponsors={sponsors}
              newestFresh={newestFresh}
              onOpen={openSponsor}
            />
          ) : (
            <ThanksSphere
              key={`sphere-${reloadKey}`}
              sponsors={sponsors}
              newestFresh={newestFresh}
              onOpen={openSponsor}
            />
          )}
        </AnimatePresence>
      </div>

      <ThanksFooter loading={loading} onRefresh={refresh} />
    </div>
  );
}
