import type { ReactNode } from "react";

interface Props {
  // 页眉：所在卷名。无卷信息时不渲染，纸张直接从章名开始。
  eyebrow?: string;
  title: string;
  children: ReactNode;
}

/**
 * 写作区纸张：把正文收进限宽、居中的纸面里。
 *
 * 纸张高度取容器剩余空间，而不是随内容增长——正文由 Monaco 渲染，
 * 它自己滚动、不对外暴露内容高度。所以页眉与章名固定在纸顶，正文在纸内滚动。
 */
export default function PaperSheet({ eyebrow, title, children }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background px-4">
      {/* 只有顶部留白：纸底不封口、底部不加圆角，纸面一直延伸出视口下沿，
          这样长文滚动时读起来是"纸还在往下"，而不是"一张短纸被截断"。 */}
      <article className="mx-auto flex min-h-0 w-full max-w-[780px] flex-1 flex-col overflow-hidden rounded-t-[3px] bg-surface shadow-paper">
        <header className="shrink-0 px-7 pt-7 pb-4 text-center select-none xl:px-10">
          {eyebrow && (
            <p className="text-[10.5px] leading-[1.35] tracking-[0.17em] text-subtle-foreground">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-1.5 font-serif text-[21px] font-semibold leading-[1.3] tracking-[0.05em] text-foreground">
            {title}
          </h1>
          <div className="mx-auto mt-4 h-px w-[26px] bg-border-strong" />
        </header>
        <div className="min-h-0 flex-1 px-7 text-left xl:px-10">
          {children}
        </div>
      </article>
    </div>
  );
}
