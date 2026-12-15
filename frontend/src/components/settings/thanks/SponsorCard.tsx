import { useTranslation } from "react-i18next";
import type { thanks } from "@/lib/wailsjs/go/models";
import SponsorAvatar from "./SponsorAvatar";

interface Props {
  sponsor: thanks.Sponsor;
  fresh: boolean;
  onOpen: () => void;
}

// SponsorCard 是网格模式（减少动效或降级展示）下的列表卡片。
export default function SponsorCard({ sponsor, fresh, onOpen }: Props) {
  const { t } = useTranslation();
  const label = sponsor.anonymous
    ? t("thanks.anonymous")
    : `@${sponsor.name ?? ""}`;
  const clickable = !sponsor.anonymous && Boolean(sponsor.url);

  const body = (
    <>
      <SponsorAvatar sponsor={sponsor} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[13px] font-medium">{label}</span>
          {fresh && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-1.5 py-px text-[10px] font-medium text-primary">
              <span className="h-1 w-1 animate-pulse rounded-full bg-primary" />
              {t("thanks.newBadge")}
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-[11px] tabular-nums text-muted-foreground">
          {sponsor.date}
        </span>
      </span>
    </>
  );

  if (!clickable) {
    return (
      <div
        data-testid="thanks-sponsor"
        className="flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left"
      >
        {body}
      </div>
    );
  }

  return (
    <button
      type="button"
      data-testid="thanks-sponsor"
      onClick={onOpen}
      className="flex w-full cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      {body}
    </button>
  );
}
