import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import type { thanks } from "@/lib/wailsjs/go/models";
import SponsorAvatar from "./SponsorAvatar";

interface Props {
  sponsor: thanks.Sponsor;
  fresh: boolean;
  onOpen: () => void;
  ref?: Ref<HTMLButtonElement>;
}

// SponsorChip 是 3D 球体上的胶囊卡片：位置和缩放由 ThanksSphere 每帧写入，
// 这里只负责内容与点击语义。
export default function SponsorChip({ sponsor, fresh, onOpen, ref }: Props) {
  const { t } = useTranslation();
  const label = sponsor.anonymous
    ? t("thanks.anonymous")
    : `@${sponsor.name ?? ""}`;

  return (
    <button
      ref={ref}
      type="button"
      data-testid="thanks-sponsor"
      onClick={onOpen}
      className="thanks-chip flex items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-3.5 text-left transition-colors hover:border-primary/45"
    >
      <SponsorAvatar sponsor={sponsor} size="sm" />
      <span className="flex flex-col leading-tight">
        <span className="max-w-[140px] truncate text-[12.5px] font-medium">
          {label}
        </span>
        <span className="text-[10px] tabular-nums text-muted-foreground">
          {sponsor.date}
        </span>
      </span>
      {fresh && (
        <span className="ml-0.5 h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-primary">
          <span className="sr-only">{t("thanks.newBadge")}</span>
        </span>
      )}
    </button>
  );
}
