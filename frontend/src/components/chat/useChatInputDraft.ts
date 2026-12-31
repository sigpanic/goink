import { useState, useCallback, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ImportChatImage, DeleteChatImage } from "@/lib/wailsjs/go/app/App";
import { app, type attachment } from "@/lib/wailsjs/go/models";
import { toastError } from "@/utils/toast";
import { errorCodeMessage, toErrorMessage } from "@/utils/error";
import { AppErr, unwrapResult } from "@/utils/wailsResult";
import type { SendResult } from "./types";
import type { ComposerHandle, QuoteData } from "./composer/types";

// 草稿 localStorage key：新格式保存富文本编辑器状态，旧格式为纯文本，读取时兼容。
const COMPOSER_PREFIX = "goink_chat_composer_";
const LEGACY_DRAFT_PREFIX = "goink_chat_draft_";
const IMAGE_DRAFT_PREFIX = "goink_chat_images_";

interface SavedComposer {
  v: 1;
  state: unknown;
}

function loadComposerDraft(key: string): SavedComposer | null {
  try {
    const raw = localStorage.getItem(COMPOSER_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedComposer;
    if (parsed && parsed.v === 1 && parsed.state) return parsed;
    return null;
  } catch {
    return null;
  }
}

function saveComposerDraft(key: string, state: unknown) {
  if (!state) {
    localStorage.removeItem(COMPOSER_PREFIX + key);
    return;
  }
  localStorage.setItem(COMPOSER_PREFIX + key, JSON.stringify({ v: 1, state }));
}

function loadImageDraft(key: string): attachment.Ref[] {
  try {
    const saved = JSON.parse(
      localStorage.getItem(IMAGE_DRAFT_PREFIX + key) || "[]",
    );
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

interface Options {
  novelId: number;
  draftKey: string;
  disabled: boolean;
  onSend: (
    message: string,
    images: attachment.Ref[],
    quotes: QuoteData[],
  ) => Promise<SendResult>;
}

export default function useChatInputDraft({
  novelId,
  draftKey,
  disabled,
  onSend,
}: Options) {
  const { t } = useTranslation();
  const [hasContent, setHasContent] = useState(false);
  const [images, setImages] = useState<attachment.Ref[]>([]);
  const imagesRef = useRef<attachment.Ref[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const importingRef = useRef(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const removingRef = useRef(false);
  const composerRef = useRef<ComposerHandle | null>(null);
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastDraftKeyRef = useRef(draftKey);

  const saveImages = useCallback((key: string, next: attachment.Ref[]) => {
    if (next.length)
      localStorage.setItem(IMAGE_DRAFT_PREFIX + key, JSON.stringify(next));
    else localStorage.removeItem(IMAGE_DRAFT_PREFIX + key);
    if (lastDraftKeyRef.current === key) {
      imagesRef.current = next;
      setImages(next);
    }
  }, []);

  const updateImages = useCallback(
    (next: attachment.Ref[]) => saveImages(draftKey, next),
    [draftKey, saveImages],
  );

  const importImages = useCallback(
    async (files: File[]) => {
      if (disabled || importingRef.current || removingRef.current) return;
      importingRef.current = true;
      setIsImporting(true);
      const scope = lastDraftKeyRef.current;
      try {
        for (const file of files) {
          if (loadImageDraft(scope).length >= 4) {
            toastError(t("chat.imageLimit"));
            break;
          }
          if (file.size > 20 * 1024 * 1024) {
            toastError(t("chat.imageFileTooLarge"));
            continue;
          }
          if (!["image/png", "image/jpeg"].includes(file.type)) {
            toastError(t("chat.invalidImageData"));
            continue;
          }
          try {
            const image = unwrapResult<attachment.Image>(
              await ImportChatImage(
                new app.ChatImageInput({
                  novel_id: novelId,
                  name: file.name,
                  data: await readImage(file),
                }),
              ),
            );
            saveImages(scope, [
              ...loadImageDraft(scope),
              { attachment_id: image.id, variant: "standard-v1" },
            ]);
          } catch (err) {
            const message =
              err instanceof AppErr
                ? errorCodeMessage(err.errCode, t)
                : undefined;
            toastError(
              message ?? toErrorMessage(err, t("chat.imageImportFailed")),
            );
          }
        }
      } finally {
        importingRef.current = false;
        setIsImporting(false);
      }
    },
    [disabled, novelId, saveImages, t],
  );

  const removeImage = useCallback(
    async (index: number) => {
      if (disabled || importingRef.current || removingRef.current) return;
      const image = imagesRef.current[index];
      if (!image) return;
      const scope = lastDraftKeyRef.current;
      removingRef.current = true;
      setIsRemoving(true);
      try {
        await DeleteChatImage(novelId, image.attachment_id);
        saveImages(
          scope,
          loadImageDraft(scope).filter(
            (ref) => ref.attachment_id !== image.attachment_id,
          ),
        );
      } catch (err) {
        toastError(toErrorMessage(err, t("chat.imageRemoveFailed")));
      } finally {
        removingRef.current = false;
        setIsRemoving(false);
      }
    },
    [disabled, novelId, saveImages, t],
  );

  const clearDraftTimer = useCallback(() => {
    if (draftTimerRef.current) {
      clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
  }, []);

  const flushDraft = useCallback(
    (key: string) => {
      clearDraftTimer();
      const composer = composerRef.current;
      saveComposerDraft(
        key,
        composer && !composer.isEmpty() ? composer.getState() : null,
      );
      localStorage.removeItem(LEGACY_DRAFT_PREFIX + key);
    },
    [clearDraftTimer],
  );

  // handleDocChange 由富文本输入框在每次文档变化时调用：
  // 更新可发送状态，并防抖保存编辑器状态（不是渲染文本）。
  const handleDocChange = useCallback(
    (text: string, quotes: QuoteData[]) => {
      setHasContent(text.trim().length > 0 || quotes.length > 0);
      clearDraftTimer();
      draftTimerRef.current = setTimeout(() => {
        draftTimerRef.current = null;
        const composer = composerRef.current;
        saveComposerDraft(
          lastDraftKeyRef.current,
          composer && !composer.isEmpty() ? composer.getState() : null,
        );
      }, 300);
    },
    [clearDraftTimer],
  );

  const submit = useCallback(() => {
    if (removingRef.current) return;
    const composer = composerRef.current;
    if (!composer) return;
    const content = composer.getText().trim();
    const quotes = composer.getQuotes();
    const sentImages = imagesRef.current;
    if (!content && quotes.length === 0 && sentImages.length === 0) return;

    const snapshot = composer.getState();
    const scope = lastDraftKeyRef.current;
    saveImages(scope, []);
    clearDraftTimer();
    localStorage.removeItem(COMPOSER_PREFIX + scope);
    localStorage.removeItem(LEGACY_DRAFT_PREFIX + scope);
    composer.clear();
    composer.focus();
    setHasContent(false);

    const restore = (sessionId: string) => {
      const target = sessionId || scope;
      const isCurrent = lastDraftKeyRef.current === target;
      const currentText = isCurrent ? (composerRef.current?.getText() ?? "") : "";
      const currentQuotes = isCurrent
        ? (composerRef.current?.getQuotes() ?? [])
        : [];
      const currentImages = isCurrent
        ? imagesRef.current
        : loadImageDraft(target);
      if (
        currentText.trim() ||
        currentQuotes.length > 0 ||
        currentImages.length > 0
      ) {
        return;
      }
      saveComposerDraft(target, snapshot);
      saveImages(target, sentImages);
      if (isCurrent && composerRef.current) {
        composerRef.current.setDocFromState(snapshot);
        setHasContent(content !== "" || quotes.length > 0);
      }
    };

    void onSend(content, sentImages, quotes)
      .then((result) => {
        if (!result.messageSaved) restore(result.sessionId);
      })
      .catch((err) => {
        toastError(toErrorMessage(err, t("chat.chatError")));
      });
  }, [clearDraftTimer, onSend, saveImages, t]);

  // 草稿恢复：draftKey 变化时先 flush 旧 key，再恢复新 key。
  useEffect(() => {
    const key = draftKey;
    const prevKey = lastDraftKeyRef.current;
    lastDraftKeyRef.current = key;

    if (prevKey && prevKey !== key) {
      flushDraft(prevKey);
    } else {
      clearDraftTimer();
    }

    const savedImages = loadImageDraft(key);
    imagesRef.current = savedImages;
    setImages(savedImages);

    const composer = composerRef.current;
    if (!composer) return;
    const saved = loadComposerDraft(key);
    if (saved) {
      composer.setDocFromState(saved.state);
    } else {
      const legacy = localStorage.getItem(LEGACY_DRAFT_PREFIX + key);
      composer.setDocFromText(legacy ?? "");
      if (legacy !== null) localStorage.removeItem(LEGACY_DRAFT_PREFIX + key);
    }
  }, [draftKey, clearDraftTimer, flushDraft]);

  // 关窗前 flush 当前编辑器状态；卸载时清理定时器。
  useEffect(() => {
    const flush = () => {
      const composer = composerRef.current;
      saveComposerDraft(
        lastDraftKeyRef.current,
        composer && !composer.isEmpty() ? composer.getState() : null,
      );
    };
    window.addEventListener("beforeunload", flush);
    return () => {
      window.removeEventListener("beforeunload", flush);
      clearDraftTimer();
    };
  }, [clearDraftTimer]);

  return {
    composerRef,
    hasContent,
    setHasContent,
    images,
    isImporting,
    isRemoving,
    updateImages,
    importImages,
    removeImage,
    handleDocChange,
    submit,
  };
}
