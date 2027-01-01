import { useCallback, useRef, useState } from "react";
import type { OnMount } from "@monaco-editor/react";
import Editor from "@/components/monaco/MonacoEditor";
import EditorContextMenu from "./context-menu/EditorContextMenu";
import { useEditorContextMenu } from "./context-menu/useEditorContextMenu";
import SelectionQuoteToolbar, {
  type SelectionQuoteHandle,
} from "./SelectionQuoteToolbar";
import { useEditorTabsStore } from "./useEditorTabsStore";

interface Props {
  value: string;
  onChange: (value: string | undefined) => void;
  onMount: OnMount;
  // 位置键 `novelId:path:mode`：按 (tab, mode) 独立保存/恢复 Monaco viewState
  // （滚动 + 光标 + 折叠）。不传则不记忆。
  positionKey?: string;
  // 传入选区引用目标后显示「添加到对话」悬浮按钮；只读/预览场景不传。
  quoteSource?: { novelId: number; path: string };
}

type EditorInstance = Parameters<OnMount>[0];
type EditorViewState = Parameters<EditorInstance["restoreViewState"]>[0];

export default function ContentEditor({
  value,
  onChange,
  onMount,
  positionKey,
  quoteSource,
}: Props) {
  const [editorInstance, setEditorInstance] = useState<EditorInstance | null>(
    null,
  );
  const toolbarRef = useRef<SelectionQuoteHandle>(null);
  const { menu, closeMenu, attach } = useEditorContextMenu(
    quoteSource
      ? { onQuote: () => toolbarRef.current?.openForSelection() }
      : undefined,
  );

  const handleMount: OnMount = useCallback(
    (editor, monaco) => {
      attach(editor, monaco);
      setEditorInstance(editor);
      editor.onDidDispose(() => setEditorInstance(null));
      if (positionKey) {
        const saved =
          useEditorTabsStore.getState().positions[positionKey]?.viewState;
        if (saved) {
          try {
            editor.restoreViewState(saved as EditorViewState);
          } catch {
            // 保存的 viewState 与当前 model 不兼容时静默忽略（内容已变化）
          }
          // Monaco 失焦时不渲染 caret（光标）。onMount 阶段同步 focus() 可能因
          // 编辑器内部尚未完成焦点绑定而静默失败（wails webview 下尤甚），
          // 延迟到下一帧再 focus。不调用 render(true)：全量重绘会引发视觉闪烁。
          let disposed = false;
          editor.onDidDispose(() => {
            disposed = true;
          });
          requestAnimationFrame(() => {
            if (disposed) return;
            editor.focus();
          });
        }
        // 同步写入 store（内存）——localStorage 落盘由 store 全局 subscribe 防抖负责。
        // 不做组件内 debounce：光标/滚动变化立即进内存，切走不丢；写盘频率不受影响。
        const save = () => {
          const vs = editor.saveViewState();
          if (vs) {
            useEditorTabsStore.getState().setPosition(positionKey, {
              viewState: vs,
              updatedAt: Date.now(),
            });
          }
        };
        editor.onDidScrollChange(save);
        editor.onDidChangeCursorPosition(save);
      }
      onMount(editor, monaco);
    },
    [attach, positionKey, onMount],
  );

  return (
    <>
      <Editor
        height="100%"
        language="plaintext"
        value={value}
        onChange={onChange}
        onMount={handleMount}
        options={{
          minimap: { enabled: false },
          lineNumbers: "on",
          scrollBeyondLastLine: false,
          // 纸面延伸出视口下沿，正文滚到文末时也要留出纸的余白，否则最后一行顶在屏幕底边。
          padding: { top: 8, bottom: 96 },
          fontSize: 17,
          lineHeight: 30,
          fontFamily: "'Noto Serif SC', 'Source Han Serif SC', serif",
          wordWrap: "on",
          automaticLayout: true,
          renderLineHighlight: "line",
          cursorSmoothCaretAnimation: "on",
          smoothScrolling: true,
          mouseWheelZoom: true,
          // 使用自绘右键菜单（见 context-menu），关掉 Monaco 自带菜单；
          // Monaco 仍会在右键时聚焦编辑器并把光标移到点击位置。
          contextmenu: false,
          unicodeHighlight: {
            nonBasicASCII: false,
            ambiguousCharacters: false,
            invisibleCharacters: false,
          },
          suggestOnTriggerCharacters: false,
          quickSuggestions: false,
          wordBasedSuggestions: "off",
        }}
      />
      <SelectionQuoteToolbar
        ref={toolbarRef}
        editor={editorInstance}
        source={quoteSource}
      />
      {menu && (
        <EditorContextMenu
          x={menu.x}
          y={menu.y}
          items={menu.items}
          onClose={closeMenu}
        />
      )}
    </>
  );
}
