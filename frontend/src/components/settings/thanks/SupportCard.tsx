import { useTranslation } from "react-i18next";
import { Heart } from "lucide-react";
import { BrowserOpenURL } from "@/lib/wailsjs/runtime/runtime";
import { SUPPORT_URL } from "./links";

// SupportCard 是名单末尾的“成为下一位支持者”入口。
export default function SupportCard() {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={() => BrowserOpenURL(SUPPORT_URL)}
      className="flex w-full items-center gap-3 rounded-xl border border-dashed p-3 text-left transition-colors hover:border-primary/50 hover:bg-muted/40"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-dashed border-primary/40 text-primary">
        <Heart className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-primary">
          {t("thanks.ctaTitle")}
        </span>
        <span className="mt-0.5 block text-[11px] leading-4 text-muted-foreground">
          {t("thanks.ctaDesc")}
        </span>
      </span>
    </button>
  );
}
