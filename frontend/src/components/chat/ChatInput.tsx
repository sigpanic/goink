import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { ArrowUp, Square, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { app } from "@/lib/wailsjs/go/models";
import { GetContent } from "@/lib/wailsjs/go/app/App";
import { toastError } from "@/utils/toast";
import { toErrorMessage } from "@/utils/error";
import ChatImages from "./ChatImages";
import SlashMenu from "./SlashMenu";
import ChatRichInput from "./composer/ChatRichInput";
import type useChatInputDraft from "./useChatInputDraft";

// charMatch 检查 q 的所有字符是否按顺序出现在 s 中（模糊匹配）
const charMatch = (s: string, q: string): boolean => {
  let qi = 0;
  for (let i = 0; i < s.length && qi < q.length; i++) {
    if (s[i] === q[qi]) qi++;
  }
  return qi === q.length;
};

// score 计算匹配得分，越低越好（0=完全匹配，1=前缀，2=包含，3=字符顺序，4=描述，5=不匹配）
const score = (c: app.SlashCommand, q: string): number => {
  const name = c.name.toLowerCase();
  if (name === q) return 0;
  if (name.startsWith(q)) return 1;
  if (name.includes(q)) return 2;
  if (charMatch(name, q)) return 3;
  if (c.description.toLowerCase().includes(q)) return 4;
  return 5;
};

interface Props {
  novelId: number;
  supportsVision: boolean;
  disabled: boolean;
  isLoading: boolean;
  isCancelling: boolean;
  placeholder: string;
  draft: ReturnType<typeof useChatInputDraft>;
  slashItems: app.SlashCommand[];
  onStop: () => void;
  onListSlash: () => void;
}

export default function ChatInput({
  novelId,
  supportsVision,
  disabled,
  isLoading,
  isCancelling,
  placeholder,
  draft,
  slashItems,
  onStop,
  onListSlash,
}: Props) {
  const { t } = useTranslation();
  const {
    composerRef,
    hasContent,
    images,
    isImporting,
    isRemoving,
    importImages,
    removeImage,
    updateImages,
    handleDocChange,
    submit,
  } = draft;

  // slash menu state
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashFilter, setSlashFilter] = useState("");
  const [slashIndex, setSlashIndex] = useState(0);
  const [slashPos, setSlashPos] = useState({ top: 0, left: 0, width: 0 });

  const q = slashFilter.toLowerCase();
  // filteredItems 用 score 过滤+排序，与 SlashMenu 渲染列表一致（修复高亮≠选中 bug）
  const filteredItems = useMemo(() => {
    if (!q) return slashItems;
    return slashItems
      .filter((c) => score(c, q) < 5)
      .sort((a, b) => score(a, q) - score(b, q));
  }, [slashItems, q]);

  // 跟踪上次 filter 值，filter 变化时同步重置 slashIndex（避免 useEffect 异步窗口导致 Enter 取到 undefined）
  const prevFilterRef = useRef("");
  // Escape 关闭后记住被放弃的 query，避免选区移动时菜单又被同一个 query 弹开。
  const dismissedRef = useRef<string | null>(null);

  const closeSlash = useCallback(() => {
    setSlashOpen(false);
    setSlashFilter("");
    setSlashIndex(0);
    prevFilterRef.current = "";
  }, []);

  // SlashMenu 以输入框整体矩形为锚点，菜单宽度与输入框一致；
  // 之前用光标矩形会导致宽度只有 1px、菜单几乎不可见。
  const boxRef = useRef<HTMLDivElement>(null);

  const updateSlashPos = useCallback(() => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (rect) {
      setSlashPos({ top: rect.top, left: rect.left, width: rect.width });
    }
  }, []);

  // applySlashSelection 先读出技能正文再插入节点：正文在发送时作为快照随消息落库，
  // 因此这里读取失败就不插入，避免留下一个没有内容的空技能块。
  const applySlashSelection = useCallback(
    (cmd: app.SlashCommand) => {
      closeSlash();
      dismissedRef.current = null;
      void (async () => {
        if (!cmd.path) {
          toastError(t("chat.skillReadFailed", { name: cmd.name }));
          return;
        }
        try {
          const content = await GetContent(novelId, cmd.path);
          if (!content.trim()) {
            toastError(t("chat.skillReadFailed", { name: cmd.name }));
            return;
          }
          composerRef.current?.insertSkill({
            name: cmd.name,
            mode: cmd.type,
            path: cmd.path,
            content,
          });
        } catch (err) {
          toastError(
            toErrorMessage(err, t("chat.skillReadFailed", { name: cmd.name })),
          );
        }
      })();
    },
    [closeSlash, composerRef, novelId, t],
  );

  // handleSlashQuery 由输入框在每次文档/选区变化时回调，query 非空即打开菜单。
  // 触发条件是「光标前存在 /query」，因此句子中间也能唤出菜单。
  const handleSlashQuery = useCallback(
    (query: string | null) => {
      if (query === null) {
        dismissedRef.current = null;
        closeSlash();
        return;
      }
      if (dismissedRef.current === query) return;
      updateSlashPos();
      if (query !== prevFilterRef.current) {
        setSlashIndex(0);
      }
      prevFilterRef.current = query;
      setSlashFilter(query);
      setSlashOpen(true);
      onListSlash();
    },
    [closeSlash, onListSlash, updateSlashPos],
  );

  // close slash on resize/scroll
  useEffect(() => {
    if (!slashOpen) return;
    const handler = () => updateSlashPos();
    window.addEventListener("resize", handler);
    window.addEventListener("scroll", handler, true);
    return () => {
      window.removeEventListener("resize", handler);
      window.removeEventListener("scroll", handler, true);
    };
  }, [slashOpen, updateSlashPos]);

  const handleSendClick = useCallback(() => {
    if (disabled || isImporting || isRemoving) return;
    if (images.length > 0 && !supportsVision) return;
    // 是否为空由 submit 读取输入框当前文档判定，避免 Enter 时用到过期的 hasContent。
    submit();
    closeSlash();
  }, [
    disabled,
    images.length,
    isImporting,
    isRemoving,
    supportsVision,
    submit,
    closeSlash,
  ]);

  // 斜杠菜单的按键状态放进 ref，供 Lexical 命令回调读取最新值。
  const slashStateRef = useRef({
    open: false,
    items: [] as app.SlashCommand[],
    index: 0,
    filter: "",
  });
  useEffect(() => {
    slashStateRef.current = {
      open: slashOpen,
      items: filteredItems,
      index: slashIndex,
      filter: slashFilter,
    };
  }, [slashOpen, filteredItems, slashIndex, slashFilter]);

  const handleComposerKey = useCallback(
    (key: "ArrowDown" | "ArrowUp" | "Enter" | "Tab" | "Escape"): boolean => {
      const state = slashStateRef.current;
      if (!state.open || state.items.length === 0) return false;
      if (key === "ArrowDown") {
        setSlashIndex((i) => (i + 1) % state.items.length);
        return true;
      }
      if (key === "ArrowUp") {
        setSlashIndex((i) => (i - 1 + state.items.length) % state.items.length);
        return true;
      }
      if (key === "Enter" || key === "Tab") {
        applySlashSelection(state.items[state.index]);
        return true;
      }
      if (key === "Escape") {
        dismissedRef.current = state.filter;
        closeSlash();
        return true;
      }
      return false;
    },
    [applySlashSelection, closeSlash],
  );

  const handleStopClick = useCallback(() => {
    onStop();
  }, [onStop]);

  return (
    <div className="px-4 pt-2 shrink-0">
      {images.length > 0 && (
        <div className="mb-2">
          <ChatImages
            novelId={novelId}
            images={images}
            disabled={disabled || isImporting || isRemoving}
            onRemove={(index) => void removeImage(index)}
            onVariantChange={(index, variant) =>
              updateImages(
                images.map((image, i) =>
                  i === index ? { ...image, variant } : image,
                ),
              )
            }
          />
          {!supportsVision && (
            <p role="status" className="mt-1 text-xs text-destructive">
              {t("chat.visionRequired")}
            </p>
          )}
        </div>
      )}
      {(isImporting || isRemoving) && (
        <p role="status" className="mb-1 text-xs text-muted-foreground">
          {t(isRemoving ? "chat.removingImages" : "chat.importingImages")}
        </p>
      )}
      {/* 输入框用 raised 层浮起，平时无描边；聚焦时补主色细边 + 3px 淡色外环。
          border 常驻 transparent 是为了聚焦时只换颜色，不引起 1px 布局跳动。 */}
      <div
        ref={boxRef}
        className="flex items-end gap-2 bg-card rounded-[16px] border border-transparent shadow-card px-2 py-2 transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary-soft"
      >
        <ChatRichInput
          ref={composerRef}
          novelId={novelId}
          placeholder={placeholder}
          disabled={disabled}
          onChange={handleDocChange}
          onSlashQuery={handleSlashQuery}
          onSubmit={handleSendClick}
          onPasteImages={(files) => void importImages(files)}
          onKeyCommand={handleComposerKey}
        />
        {isLoading && !hasContent && images.length === 0 ? (
          <button
            aria-label={t("chat.stopGeneration")}
            onClick={handleStopClick}
            disabled={isCancelling}
            className="w-8 h-8 min-w-8 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground transition-colors duration-150 hover:bg-destructive/85 disabled:opacity-70 shrink-0"
          >
            {isCancelling ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Square className="w-4 h-4" fill="currentColor" />
            )}
          </button>
        ) : (
          <button
            aria-label={t("chat.sendMessage")}
            disabled={
              disabled ||
              isImporting ||
              isRemoving ||
              (!hasContent && images.length === 0) ||
              (images.length > 0 && !supportsVision)
            }
            onClick={handleSendClick}
            className="w-8 h-8 min-w-8 flex items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors duration-150 hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground/40 shrink-0"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}
      </div>

      {slashOpen && filteredItems.length > 0 && (
        <SlashMenu
          slashItems={filteredItems}
          selectedIndex={slashIndex}
          position={slashPos}
          onSelect={applySlashSelection}
          onHover={setSlashIndex}
        />
      )}
    </div>
  );
}
