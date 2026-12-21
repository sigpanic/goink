import { useTranslation } from "react-i18next";
import { AlertTriangle } from "lucide-react";

interface Props {
  text: string;
  onRetry: () => void;
}

// ThanksBanner 展示名单降级或加载失败提示，重试会强制刷新。
export default function ThanksBanner({ text, onRetry }: Props) {
  const { t } = useTranslation();
  return (
    <div className="mt-3 flex items-center gap-2 rounded-lg border border-warning-border bg-warning px-3 py-2 text-[11px] text-warning-foreground">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      <span className="min-w-0 flex-1">{text}</span>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 rounded-md border border-warning-border px-2 py-0.5 transition-colors hover:bg-warning-border/30"
      >
        {t("thanks.retry")}
      </button>
    </div>
  );
}
