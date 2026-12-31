import { useState } from "react";
import { Quote as QuoteIcon, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { QuoteData } from "./types";

interface Props {
  data: QuoteData;
  readOnly?: boolean;
  onRemove?: () => void;
}

function preview(text: string, max = 28): string {
  return text.length > max ? text.slice(0, max) + "…" : text;
}

// QuoteChip 同时用于输入框内的引用节点和消息气泡内的只读引用。
// 折叠时只占一行，展开后显示完整原文与批注。
export default function QuoteChip({ data, readOnly, onRemove }: Props) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const lineLabel =
    data.line_start === data.line_end
      ? t("chat.quoteLine", { line: data.line_start })
      : t("chat.quoteLineRange", {
          start: data.line_start,
          end: data.line_end,
        });

  return (
    <span
      className="my-0.5 mr-1 inline-block max-w-full rounded-md border bg-muted/50 align-middle text-xs text-foreground"
      contentEditable={false}
      onMouseDown={(event) => event.preventDefault()}
    >
      <span className="flex max-w-full items-center gap-1">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-1 px-2 py-1 text-left"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
        >
          <QuoteIcon className="h-3 w-3 shrink-0 text-muted-foreground" />
          <span className="shrink-0 text-muted-foreground">
            {data.path} · {lineLabel}
          </span>
          {!expanded && (
            <span className="max-w-[12rem] truncate">{preview(data.quote)}</span>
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
          <span className="block max-h-40 overflow-y-auto whitespace-pre-wrap border-t px-2 py-1 text-muted-foreground">
            {data.quote}
          </span>
          {data.note && (
            <span className="block border-t px-2 py-1 text-muted-foreground">
              {t("chat.quoteNote")}：{data.note}
            </span>
          )}
        </>
      )}
    </span>
  );
}
