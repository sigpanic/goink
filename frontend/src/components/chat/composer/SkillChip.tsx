import { Play, Star, X, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SkillData } from "./types";

// 与斜杠菜单保持同一套 mode 配色，用户选完技能后仍能一眼看出类型。
const MODE_META = {
  auto: { icon: Zap, tint: "bg-tag-amber text-tag-amber-foreground" },
  manual: { icon: Play, tint: "bg-tag-blue text-tag-blue-foreground" },
  always: { icon: Star, tint: "bg-tag-green text-tag-green-foreground" },
} as const;

const MODE_LABEL_KEY: Record<string, string> = {
  auto: "chat.smart",
  manual: "chat.command",
  always: "chat.permanent",
};

interface Props {
  data: SkillData;
  readOnly?: boolean;
  onRemove?: () => void;
}

// SkillChip 是输入框内技能节点的展示：技能名、mode 标签与删除按钮。
// 正文本身不进 chip，只随消息快照发往后端。
export default function SkillChip({ data, readOnly, onRemove }: Props) {
  const { t } = useTranslation();
  const meta = MODE_META[data.mode as keyof typeof MODE_META] ?? MODE_META.auto;
  const Icon = meta.icon;

  return (
    <span
      className="my-0.5 mr-1 inline-flex max-w-full items-center gap-1.5 align-middle rounded-lg border border-border/60 bg-background/70 py-1 pl-1.5 pr-1 text-xs shadow-xs"
      contentEditable={false}
      title={data.path}
      onMouseDown={(event) => event.preventDefault()}
    >
      <span
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded ${meta.tint}`}
      >
        <Icon className="h-2.5 w-2.5" />
      </span>
      <span className="shrink-0 font-medium text-foreground">{data.name}</span>
      <span className="shrink-0 text-muted-foreground">
        {t(MODE_LABEL_KEY[data.mode] ?? MODE_LABEL_KEY.auto)}
      </span>
      {!readOnly && onRemove && (
        <button
          type="button"
          aria-label={t("chat.removeSkill")}
          className="ml-0.5 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={onRemove}
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}
