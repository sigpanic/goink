import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { OnMount } from "@monaco-editor/react";
import { toastError } from "@/utils/toast";
import { readClipboardText, writeClipboardText } from "./clipboard";
import type { EditorMenuItem } from "./EditorContextMenu";

type EditorInstance = Parameters<OnMount>[0];
type MonacoApi = Parameters<OnMount>[1];

interface MenuState {
  x: number;
  y: number;
  items: EditorMenuItem[];
}

interface Disposable {
  dispose: () => void;
}

const IS_MAC =
  typeof navigator !== "undefined" &&
  /Macintosh|Mac OS X/.test(navigator.userAgent);

function shortcut(key: string): string {
  return IS_MAC ? `⌘${key}` : `Ctrl+${key}`;
}

// 自定义编辑器右键菜单：接管 Monaco 的右键事件和 Ctrl+C/Ctrl+X，剪贴板读写
// 走 Wails 原生通道，不依赖 webview 对 execCommand/copy 事件的支持。
export function useEditorContextMenu(options?: { onQuote?: () => void }) {
  const { t } = useTranslation();
  const editorRef = useRef<EditorInstance | null>(null);
  const disposablesRef = useRef<Disposable[]>([]);
  const [menu, setMenu] = useState<MenuState | null>(null);
  // 回调存 ref：菜单项在右键时才构建，避免 attach 闭包捕获首次渲染的旧回调。
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const closeMenu = useCallback(() => setMenu(null), []);

  useEffect(
    () => () => {
      for (const disposable of disposablesRef.current) disposable.dispose();
      disposablesRef.current = [];
    },
    [],
  );

  const selectedText = useCallback(() => {
    const editor = editorRef.current;
    const model = editor?.getModel();
    if (!editor || !model) return { text: "", ranges: [] };
    const ranges =
      editor.getSelections()?.filter((range) => !range.isEmpty()) ?? [];
    // 多光标时按选区顺序拼接，和 Monaco 原生复制行为一致。
    return {
      text: ranges.map((range) => model.getValueInRange(range)).join("\n"),
      ranges,
    };
  }, []);

  const copySelection = useCallback(async () => {
    const editor = editorRef.current;
    const { text } = selectedText();
    if (!editor || !text) return false;
    const copied = await writeClipboardText(text);
    // 点击菜单项会让编辑器失焦，复制完成后恢复焦点。
    editor.focus();
    if (!copied) toastError(t("content.contextMenu.copyFailed"));
    return copied;
  }, [selectedText, t]);

  const cutSelection = useCallback(async () => {
    const editor = editorRef.current;
    const model = editor?.getModel();
    if (!editor || !model) return;
    const { ranges } = selectedText();
    if (ranges.length === 0) return;
    if (!(await copySelection())) return;
    // 从后往前删除，避免前一次编辑改变后面 range 的偏移。
    const edits = [...ranges]
      .sort(
        (a, b) =>
          model.getOffsetAt(b.getStartPosition()) -
          model.getOffsetAt(a.getStartPosition()),
      )
      .map((range) => ({ range, text: "" }));
    editor.pushUndoStop();
    editor.executeEdits("goink.contextMenu.cut", edits);
    editor.pushUndoStop();
    editor.focus();
  }, [copySelection, selectedText]);

  const pasteSelection = useCallback(async () => {
    const editor = editorRef.current;
    if (!editor) return;
    const text = await readClipboardText();
    if (text === null) {
      toastError(t("content.contextMenu.pasteFailed"));
      return;
    }
    if (text === "") {
      editor.focus();
      return;
    }
    editor.pushUndoStop();
    // 交给 Monaco 的 paste 命令处理，保留多光标和撤销语义。
    editor.trigger("keyboard", "paste", { text });
    editor.pushUndoStop();
    editor.focus();
  }, [t]);

  const selectAll = useCallback(() => {
    const editor = editorRef.current;
    const model = editor?.getModel();
    if (!editor || !model) return;
    editor.setSelection(model.getFullModelRange());
    editor.focus();
  }, []);

  const undo = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.trigger("keyboard", "undo", null);
    editor.focus();
  }, []);

  const redo = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.trigger("keyboard", "redo", null);
    editor.focus();
  }, []);

  const buildItems = useCallback((): EditorMenuItem[] => {
    const model = editorRef.current?.getModel();
    const { text } = selectedText();
    const hasSelection = text !== "";
    return [
      {
        id: "undo",
        label: t("content.contextMenu.undo"),
        shortcut: shortcut("Z"),
        disabled: !model?.canUndo(),
        onSelect: undo,
      },
      {
        id: "redo",
        label: t("content.contextMenu.redo"),
        shortcut: IS_MAC ? "⇧⌘Z" : "Ctrl+Y",
        disabled: !model?.canRedo(),
        onSelect: redo,
      },
      {
        id: "cut",
        label: t("content.contextMenu.cut"),
        shortcut: shortcut("X"),
        separatorBefore: true,
        disabled: !hasSelection,
        onSelect: () => void cutSelection(),
      },
      {
        id: "copy",
        label: t("content.contextMenu.copy"),
        shortcut: shortcut("C"),
        disabled: !hasSelection,
        onSelect: () => void copySelection(),
      },
      {
        id: "paste",
        label: t("content.contextMenu.paste"),
        shortcut: shortcut("V"),
        onSelect: () => void pasteSelection(),
      },
      ...(optionsRef.current?.onQuote
        ? [
            {
              id: "addToChat",
              label: t("content.contextMenu.addToChat"),
              disabled: !hasSelection,
              onSelect: () => optionsRef.current?.onQuote?.(),
            },
          ]
        : []),
      {
        id: "selectAll",
        label: t("content.contextMenu.selectAll"),
        shortcut: shortcut("A"),
        separatorBefore: true,
        onSelect: selectAll,
      },
    ];
  }, [
    copySelection,
    cutSelection,
    pasteSelection,
    redo,
    selectAll,
    selectedText,
    t,
    undo,
  ]);

  const attach = useCallback(
    (editor: EditorInstance, monaco: MonacoApi) => {
      editorRef.current = editor;
      disposablesRef.current.push(
        editor.onContextMenu((event) => {
          // 滚动条、overlay widget 等没有文本位置的目标保持原生行为。
          if (!event.target.position) return;
          event.event.preventDefault();
          event.event.stopPropagation();
          setMenu({
            x: event.event.browserEvent.clientX,
            y: event.event.browserEvent.clientY,
            items: buildItems(),
          });
        }),
        editor.addAction({
          id: "goink.contextMenu.copy",
          label: t("content.contextMenu.copy"),
          // 只在编辑器文本获得焦点时生效，避免抢走查找框等内嵌输入框的 Ctrl+C。
          keybindingContext: "textInputFocus",
          keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyC],
          run: () => void copySelection(),
        }),
        editor.addAction({
          id: "goink.contextMenu.cut",
          label: t("content.contextMenu.cut"),
          keybindingContext: "textInputFocus",
          keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyX],
          run: () => void cutSelection(),
        }),
      );
    },
    [buildItems, copySelection, cutSelection, t],
  );

  return { menu, closeMenu, attach };
}
