import { useMemo, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { Quote as QuoteIcon, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { cachedFileDescription } from "@/components/content/fileDescription";
import { useQuoteNovelId } from "./QuoteNovelContext";
import type { QuoteData } from "./types";

interface Props {
  data: QuoteData;
  novelId?: number;
  readOnly?: boolean;
  // 输入框内不展示 hover 详情，避免遮挡正在编辑的内容；气泡内才开启。
  hoverPreview?: boolean;
  onRemove?: () => void;
}

function preview(text: string, max = 28): string {
  return text.length > max ? text.slice(0, max) + "…" : text;
}

// QuoteChip 同时用于输入框内的引用节点和消息气泡内的只读引用。
// 折叠时只占一行，悬停显示详情，点击可就地展开，展开后可移除。
export default function QuoteChip({
  data,
  novelId,
  readOnly,
  hoverPreview = false,
  onRemove,
}: Props) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const contextNovelId = useQuoteNovelId();
  const resolvedNovelId = novelId ?? contextNovelId;
  const [expanded, setExpanded] = useState(false);
  const [hoverRect, setHoverRect] = useState<DOMRect | null>(null);

  // 方案 A：按当前章节列表解析显示名，找不到时回退到文件路径。
  const label = useMemo(() => {
    if (!resolvedNovelId) return data.path;
    return cachedFileDescription(qc, resolvedNovelId, data.path, t).title;
  }, [data.path, qc, resolvedNovelId, t]);

  const lineLabel =
    data.line_start === data.line_end
      ? t("chat.quoteLine", { line: data.line_start })
      : t("chat.quoteLineRange", {
          start: data.line_start,
          end: data.line_end,
        });

  const onMouseEnter = (event: MouseEvent<HTMLElement>) => {
    setHoverRect(event.currentTarget.getBoundingClientRect());
  };

  const hoverPanel =
    hoverPreview && hoverRect && !expanded
      ? createPortal(
          <div
            className="pointer-events-none fixed z-[9999] w-[320px] rounded-lg border bg-background p-2.5 text-xs shadow-lg"
            style={{
              left: Math.max(
                8,
                Math.min(hoverRect.left, window.innerWidth - 328),
              ),
              top: Math.min(hoverRect.bottom + 6, window.innerHeight - 220),
            }}
          >
            <div className="mb-1 text-[11px] text-muted-foreground">
              {label} · {lineLabel}
            </div>
            <div className="max-h-40 overflow-hidden whitespace-pre-wrap leading-relaxed">
              {data.quote}
            </div>
            {data.note && (
              <div className="mt-1.5 border-t pt-1.5 text-muted-foreground">
                {t("chat.quoteNote")}：{data.note}
              </div>
            )}
          </div>,
          document.body,
        )
      : null;

  return (
    <span
      className="my-0.5 mr-1 inline-block max-w-full rounded-lg border border-border/60 bg-background/70 align-middle text-xs shadow-xs"
      contentEditable={false}
      onMouseDown={(event) => event.preventDefault()}
      onMouseEnter={hoverPreview ? onMouseEnter : undefined}
      onMouseLeave={hoverPreview ? () => setHoverRect(null) : undefined}
    >
      <span className="flex max-w-full items-center gap-1">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1.5 text-left"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
        >
          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-muted">
            <QuoteIcon className="h-2.5 w-2.5 text-muted-foreground" />
          </span>
          <span
            className="flex shrink-0 items-center gap-1 text-muted-foreground"
            title={data.path}
          >
            {data.index ? (
              <span className="font-medium text-foreground/70">
                #{data.index}
              </span>
            ) : null}
            <span>
              {label} · {lineLabel}
            </span>
          </span>
          {!expanded && (
            <span className="max-w-[12rem] truncate text-foreground/80">
              {preview(data.quote)}
            </span>
          )}
          {data.note && (
            <span className="shrink-0 rounded bg-tag-amber px-1 text-[10px] text-tag-amber-foreground">
              {t("chat.quoteNote")}
            </span>
          )}
        </button>
        {!readOnly && onRemove && (
          <button
            type="button"
            aria-label={t("chat.removeQuote")}
            className="mr-1 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={onRemove}
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </span>
      {expanded && (
        <>
          <span className="block max-h-40 overflow-y-auto whitespace-pre-wrap border-t px-2 py-1.5 text-muted-foreground">
            {data.quote}
          </span>
          {data.note && (
            <span className="block border-t px-2 py-1.5 text-muted-foreground">
              {t("chat.quoteNote")}：{data.note}
            </span>
          )}
        </>
      )}
      {hoverPanel}
    </span>
  );
}
