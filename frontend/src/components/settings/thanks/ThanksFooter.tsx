import { useTranslation } from "react-i18next";
import { ExternalLink, Heart, RefreshCw } from "lucide-react";
import { BrowserOpenURL } from "@/lib/wailsjs/runtime/runtime";
import { cn } from "@/utils/cn";
import { SUPPORT_URL, THANKS_URL } from "./links";

interface Props {
  loading: boolean;
  onRefresh: () => void;
}

// ThanksFooter 放赞赏入口、完整名单与刷新。
export default function ThanksFooter({ loading, onRefresh }: Props) {
  const { t } = useTranslation();
  return (
    <footer className="mt-3 flex shrink-0 flex-wrap items-center gap-2 border-t pt-3">
      <span className="min-w-0 flex-1 text-[11px] leading-4 text-muted-foreground">
        {t("thanks.footerHint")}
      </span>
      <button
        type="button"
        onClick={() => BrowserOpenURL(SUPPORT_URL)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs text-primary-foreground transition-opacity hover:opacity-90"
      >
        <Heart className="h-3.5 w-3.5" />
        {t("thanks.support")}
      </button>
      <button
        type="button"
        onClick={() => BrowserOpenURL(THANKS_URL)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs transition-colors hover:bg-muted"
      >
        {t("thanks.fullList")}
        <ExternalLink className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        aria-label={t("thanks.refresh")}
        title={t("thanks.refresh")}
        disabled={loading}
        onClick={onRefresh}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
      >
        <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
      </button>
    </footer>
  );
}
