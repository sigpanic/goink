import { Fragment, memo, useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTimeAgo } from "@/hooks/useTimeAgo";
import Markdown from "@/components/Markdown";
import type { attachment } from "@/lib/wailsjs/go/models";
import { ClipboardSetText } from "@/lib/wailsjs/runtime/runtime";
import { toastError } from "@/utils/toast";
import ChatImages from "./ChatImages";
import QuoteChip from "./composer/QuoteChip";
import SkillChip from "./composer/SkillChip";
import type { QuoteData } from "./composer/types";
import type { UserContextItem } from "./types";

// InlineItem 是带位置的上下文项；旧消息缺 offset 或 placeholder 时不会走到这里。
type InlineItem = UserContextItem & { offset: number; placeholder: string };

type BubbleSegment = { text: string } | { item: InlineItem };

// splitByPlaceholders 按码点切分正文，把占位区间换成 chip。
// 位置越界或互相重叠的项直接跳过，宁可少渲染一个 chip 也不切坏正文。
function splitByPlaceholders(
  content: string,
  items: InlineItem[],
): BubbleSegment[] {
  const runes = [...content];
  const segments: BubbleSegment[] = [];
  let cursor = 0;
  for (const item of items) {
    const end = item.offset + [...item.placeholder].length;
    if (item.offset < cursor || end > runes.length) continue;
    if (item.offset > cursor) {
      segments.push({ text: runes.slice(cursor, item.offset).join("") });
    }
    segments.push({ item });
    cursor = end;
  }
  if (cursor < runes.length)
    segments.push({ text: runes.slice(cursor).join("") });
  return segments;
}

interface Props {
  role: "user" | "assistant";
  content: string;
  novelId?: number;
  images?: attachment.Ref[];
  context?: UserContextItem[];
  copyable?: boolean;
  sentAt?: string;
}

export default memo(function MessageBubble({
  role,
  content,
  novelId = 0,
  images = [],
  context = [],
  copyable = false,
  sentAt,
}: Props) {
  const { t, i18n } = useTranslation();
  const [copying, setCopying] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const isUser = role === "user";

  // 有位置信息的项内联展示，其余（旧数据）回到「chip 在上、正文在下」。
  const positioned = context
    .filter(
      (item): item is InlineItem =>
        typeof item.offset === "number" && !!item.placeholder,
    )
    .sort((a, b) => a.offset - b.offset);
  const floating = context.filter(
    (item) => !(typeof item.offset === "number" && !!item.placeholder),
  );
  const segments =
    positioned.length > 0 ? splitByPlaceholders(content, positioned) : null;

  const formatQuote = (quote: QuoteData): string => {
    const lines =
      quote.line_start === quote.line_end
        ? t("chat.quoteLine", { line: quote.line_start })
        : t("chat.quoteLineRange", {
            start: quote.line_start,
            end: quote.line_end,
          });
    const parts = [`[${quote.path} · ${lines}]`, quote.quote];
    if (quote.note) parts.push(`${t("chat.quoteNote")}：${quote.note}`);
    return parts.join("\n");
  };
  // 复制保留占位原文；引用原文与批注照旧附加，技能正文不复制，避免带出整份文件。
  const copyText = [
    ...context
      .filter(
        (item): item is Extract<UserContextItem, { type: "quote" }> =>
          item.type === "quote",
      )
      .map((item) => formatQuote(item.data)),
    content,
  ]
    .filter((part) => part.trim().length > 0)
    .join("\n\n");
  const copied = copiedText === copyText;
  const canCopy = copyable && copyText.trim().length > 0;
  const date = sentAt ? new Date(sentAt) : null;
  const hasTime = !!sentAt && date !== null && Number.isFinite(date.getTime());
  const timeAgo = useTimeAgo(copyable && hasTime, "message");

  useEffect(() => {
    if (copiedText === null) return;
    const timer = window.setTimeout(() => setCopiedText(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedText]);

  async function copy() {
    setCopying(true);
    try {
      if (await ClipboardSetText(copyText)) setCopiedText(copyText);
      else toastError(t("chat.copyMessageFailed"));
    } catch {
      toastError(t("chat.copyMessageFailed"));
    } finally {
      setCopying(false);
    }
  }

  const renderChip = (item: UserContextItem) =>
    item.type === "quote" ? (
      <QuoteChip data={item.data} novelId={novelId} readOnly hoverPreview />
    ) : (
      <SkillChip data={item.data} readOnly />
    );

  const bodyClass = isUser
    ? "max-h-[min(320px,40vh)] overflow-y-auto overscroll-contain rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring/60"
    : undefined;

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div className="group/message min-w-0 max-w-[85%]">
        {/* 气泡不再用实心主色与描边：用户侧是主色淡底 + 正文色文字，
            助手侧是 raised 层 + 1 级阴影；朝向角用 4px 圆角点出方向。 */}
        <div
          className={`space-y-3 px-4 py-3 [overflow-wrap:anywhere] ${
            isUser
              ? "rounded-[14px_14px_4px_14px] bg-primary-soft-2 text-foreground"
              : "rounded-[14px_14px_14px_4px] bg-card text-foreground shadow-card"
          }`}
        >
          {floating.length > 0 && (
            <div className="flex flex-col items-start gap-1">
              {floating.map((item, index) => (
                <Fragment key={index}>{renderChip(item)}</Fragment>
              ))}
            </div>
          )}
          {images.length > 0 && (
            <ChatImages novelId={novelId} images={images} />
          )}
          {segments ? (
            <div
              role={isUser ? "group" : undefined}
              aria-label={isUser ? t("chat.userInput") : undefined}
              tabIndex={isUser ? 0 : undefined}
              className={bodyClass}
            >
              <div className="whitespace-pre-wrap leading-relaxed">
                {segments.map((segment, index) =>
                  "text" in segment ? (
                    <Fragment key={index}>{segment.text}</Fragment>
                  ) : (
                    <Fragment key={index}>{renderChip(segment.item)}</Fragment>
                  ),
                )}
              </div>
            </div>
          ) : (
            content && (
              <div
                role={isUser ? "group" : undefined}
                aria-label={isUser ? t("chat.userInput") : undefined}
                tabIndex={isUser ? 0 : undefined}
                className={bodyClass}
              >
                <Markdown
                  content={content}
                  className={`${isUser ? "markdown-user " : ""}leading-relaxed [&>:first-child]:mt-0 [&>:last-child]:mb-0`}
                />
              </div>
            )
          )}
        </div>
        {copyable && (canCopy || hasTime) && (
          <div className="mt-1 flex h-6 items-center justify-end gap-2 px-1 text-xs text-muted-foreground">
            {hasTime && (
              <time
                dateTime={sentAt}
                title={date.toLocaleString(i18n.language)}
                className="opacity-0 transition-opacity group-hover/message:opacity-100 group-focus-within/message:opacity-100"
              >
                {timeAgo(sentAt)}
              </time>
            )}
            {canCopy && (
              <button
                type="button"
                aria-label={t(
                  copied ? "chat.messageCopied" : "chat.copyMessage",
                )}
                title={t(copied ? "chat.messageCopied" : "chat.copyMessage")}
                disabled={copying}
                onClick={() => void copy()}
                className="rounded p-1 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            )}
            {copied && (
              <span role="status" className="sr-only">
                {t("chat.messageCopied")}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
