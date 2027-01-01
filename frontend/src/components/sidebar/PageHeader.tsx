import type { ReactNode } from "react";

interface Props {
  /** 已完成的 i18n 文案，计数由调用方自行插值，避免两处各拼一次。 */
  title: string;
  /** 标题前的可选图标，目前只有 Git 历史用到。 */
  icon?: ReactNode;
  /** 右侧操作区，通常是一到两个图标按钮，也可放计数。 */
  actions?: ReactNode;
}

// 侧栏列表的统一页头。11 个列表面板原本各写一份容器，
// 高度、内边距、标题颜色、分隔线强度互不相同。
export default function PageHeader({ title, icon, actions }: Props) {
  return (
    <div className="h-[42px] flex items-center gap-2 px-3.5 border-b border-border-subtle shrink-0">
      {icon && <span className="shrink-0 text-muted-foreground">{icon}</span>}
      <span className="text-xs font-medium text-foreground truncate">
        {title}
      </span>
      {actions && (
        <div className="ml-auto flex items-center gap-0.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}
