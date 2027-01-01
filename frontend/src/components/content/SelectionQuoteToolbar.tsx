import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Quote as QuoteIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { OnMount } from "@monaco-editor/react";
import { toastError } from "@/utils/toast";
import { useComposerBridgeStore } from "@/stores/useComposerBridgeStore";
import type { QuoteData } from "@/components/chat/composer/types";

type EditorInstance = Parameters<OnMount>[0];

export interface SelectionQuoteHandle {
  openForSelection(): void;
}

interface Props {
  editor: EditorInstance | null;
  source?: { novelId: number; path: string };
}

interface Anchor {
  top: number;
  left: number;
}

interface CommentAnchor extends Anchor {
  id: string;
}

const MAX_QUOTE_RUNES = 20000;
let quoteSeq = 0;

// SelectionQuoteToolbar 在 Monaco 选区旁显示「添加到对话」，
// 点击后把引用投递给聊天输入框，并在附近弹出可选批注浮层。
const SelectionQuoteToolbar = forwardRef<SelectionQuoteHandle, Props>(
  function SelectionQuoteToolbar({ editor, source }, ref) {
    const { t } = useTranslation();
    const [anchor, setAnchor] = useState<Anchor | null>(null);
    const [comment, setComment] = useState<CommentAnchor | null>(null);
    const [note, setNote] = useState("");

    const anchorForSelection = useCallback(() => {
      if (!editor) return null;
      const selection = editor.getSelection();
      if (!selection || selection.isEmpty()) return null;
      const position = editor.getScrolledVisiblePosition(
        selection.getEndPosition(),
      );
      const dom = editor.getDomNode();
      if (!position || !dom) return null;
      const rect = dom.getBoundingClientRect();
      return {
        top: Math.max(rect.top + 4, rect.top + position.top - 34),
        left: Math.max(
          8,
          Math.min(rect.left + position.left, window.innerWidth - 150),
        ),
        position,
        rect,
      };
    }, [editor]);

    // 选区、滚动、窗口尺寸变化时重算按钮位置；选区为空时隐藏。
    useEffect(() => {
      if (!editor || !source) {
        setAnchor(null);
        return;
      }
      const update = () => {
        const next = anchorForSelection();
        setAnchor(next ? { top: next.top, left: next.left } : null);
      };
      const disposables = [
        editor.onDidChangeCursorSelection(update),
        editor.onDidScrollChange(update),
        editor.onDidFocusEditorText(update),
      ];
      window.addEventListener("resize", update);
      update();
      return () => {
        for (const disposable of disposables) disposable.dispose();
        window.removeEventListener("resize", update);
      };
    }, [anchorForSelection, editor, source]);

    const openForSelection = useCallback(() => {
      if (!editor || !source) return;
      const selection = editor.getSelection();
      const model = editor.getModel();
      if (!selection || selection.isEmpty() || !model) return;
      const text = model.getValueInRange(selection).trim();
      if (!text) return;
      if (Array.from(text).length > MAX_QUOTE_RUNES) {
        toastError(t("content.quoteTooLong"));
        return;
      }
      const quote: QuoteData = {
        id: `q_${Date.now().toString(36)}_${++quoteSeq}`,
        path: source.path,
        line_start: selection.startLineNumber,
        line_end: selection.endLineNumber,
        quote: text,
      };
      useComposerBridgeStore.getState().push(quote);

      const next = anchorForSelection();
      if (next) {
        setNote("");
        setComment({
          id: quote.id,
          top: next.rect.top + next.position.top + next.position.height + 8,
          left: Math.max(
            8,
            Math.min(
              next.rect.left + next.position.left,
              window.innerWidth - 300,
            ),
          ),
        });
      }
    }, [anchorForSelection, editor, source, t]);

    useImperativeHandle(ref, () => ({ openForSelection }), [openForSelection]);

    const closeComment = useCallback(() => setComment(null), []);

    // 批注只在确认时写回引用块：逐字更新会触发编辑器更新并抢走输入焦点。
    const confirmComment = useCallback(() => {
      if (!comment) return;
      const value = note.trim();
      if (value) {
        useComposerBridgeStore.getState().updateNote(comment.id, value);
      }
      setComment(null);
    }, [comment, note]);

    // 点击浮层外或按 Esc 关闭，已输入内容不写回。
    useEffect(() => {
      if (!comment) return;
      const onPointerDown = (event: MouseEvent) => {
        const target = event.target as HTMLElement | null;
        if (target?.closest("[data-quote-comment]")) return;
        closeComment();
      };
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") closeComment();
      };
      document.addEventListener("mousedown", onPointerDown);
      document.addEventListener("keydown", onKeyDown);
      return () => {
        document.removeEventListener("mousedown", onPointerDown);
        document.removeEventListener("keydown", onKeyDown);
      };
    }, [closeComment, comment]);

    if (!source) return null;

    return (
      <>
        {anchor &&
          !comment &&
          createPortal(
            <button
              type="button"
              onPointerDown={(event) => event.preventDefault()}
              onClick={openForSelection}
              style={{ top: anchor.top, left: anchor.left }}
              className="fixed z-[9998] flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-xs shadow-md hover:bg-muted"
            >
              <QuoteIcon className="h-3 w-3" />
              {t("content.addToChat")}
            </button>,
            document.body,
          )}
        {comment &&
          createPortal(
            <div
              data-quote-comment
              style={{ top: comment.top, left: comment.left }}
              className="fixed z-[9999] w-[280px] rounded-md border bg-background p-2 shadow-lg"
            >
              <textarea
                autoFocus
                value={note}
                onChange={(event) => setNote(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    closeComment();
                    return;
                  }
                  if (
                    event.key === "Enter" &&
                    (event.metaKey || event.ctrlKey)
                  ) {
                    event.preventDefault();
                    confirmComment();
                  }
                }}
                placeholder={t("content.quoteCommentPlaceholder")}
                rows={2}
                className="w-full resize-none rounded border bg-transparent px-2 py-1 text-xs leading-relaxed outline-none"
              />
              <div className="mt-1.5 flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={closeComment}
                  className="rounded px-2 py-1 text-xs text-muted-foreground hover:bg-muted"
                >
                  {t("content.quoteCommentCancel")}
                </button>
                <button
                  type="button"
                  onClick={confirmComment}
                  className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground hover:bg-primary/90"
                >
                  {t("content.quoteCommentConfirm")}
                </button>
              </div>
            </div>,
            document.body,
          )}
      </>
    );
  },
);

export default SelectionQuoteToolbar;
