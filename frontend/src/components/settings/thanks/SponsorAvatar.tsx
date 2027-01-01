import { useState } from "react";
import { Heart } from "lucide-react";
import type { thanks } from "@/lib/wailsjs/go/models";
import { cn } from "@/utils/cn";

interface Props {
  sponsor: thanks.Sponsor;
  size?: "sm" | "md";
}

const SIZE_CLASS = {
  sm: "h-[30px] w-[30px] text-xs",
  md: "h-11 w-11 text-sm",
};

const ICON_CLASS = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
};

// 只从 github.com 主页链接推导头像；其他链接没有可靠的公开头像来源，回落首字母。
function avatarURL(sponsor: thanks.Sponsor): string | null {
  if (!sponsor.url) return null;
  const match = /^https:\/\/github\.com\/([^/?#]+)\/?$/.exec(sponsor.url);
  return match ? `https://avatars.githubusercontent.com/${match[1]}?v=4` : null;
}

// SponsorAvatar 统一处理实名头像、加载失败回落与匿名占位。
export default function SponsorAvatar({ sponsor, size = "md" }: Props) {
  const [broken, setBroken] = useState(false);
  const src = avatarURL(sponsor);
  const sizeClass = SIZE_CLASS[size];

  if (sponsor.anonymous) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full border border-dashed text-muted-foreground",
          sizeClass,
        )}
      >
        <Heart className={ICON_CLASS[size]} />
      </span>
    );
  }

  const initial = (sponsor.name ?? "?").slice(0, 1).toUpperCase();
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted font-semibold text-primary",
        sizeClass,
      )}
    >
      {src && !broken ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        initial
      )}
    </span>
  );
}
