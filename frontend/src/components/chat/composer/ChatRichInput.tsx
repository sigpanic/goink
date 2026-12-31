import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import { LexicalExtensionComposer } from "@lexical/react/LexicalExtensionComposer";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { HistoryExtension } from "@lexical/history";
import { RichTextExtension } from "@lexical/rich-text";
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $nodesOfType,
  COMMAND_PRIORITY_EDITOR,
  COMMAND_PRIORITY_HIGH,
  FORMAT_TEXT_COMMAND,
  KEY_ARROW_DOWN_COMMAND,
  KEY_ARROW_UP_COMMAND,
  KEY_ENTER_COMMAND,
  KEY_ESCAPE_COMMAND,
  KEY_TAB_COMMAND,
  PASTE_COMMAND,
  defineExtension,
  type LexicalCommand,
  type LexicalEditor,
  type LexicalNode,
  type SerializedEditorState,
} from "lexical";
import {
  ChatQuoteNode,
  $createChatQuoteNode,
  $isChatQuoteNode,
} from "./QuoteNode";
import {
  INSERT_QUOTE_COMMAND,
  SET_COMPOSER_TEXT_COMMAND,
  UPDATE_QUOTE_NOTE_COMMAND,
} from "./commands";
import type { ComposerHandle, QuoteData } from "./types";
import { useComposerBridgeStore } from "@/stores/useComposerBridgeStore";
import { QuoteNovelContext } from "./QuoteNovelContext";

interface Props {
  novelId: number;
  placeholder: string;
  disabled: boolean;
  onChange: (text: string, quotes: QuoteData[]) => void;
  onSubmit: () => void;
  onPasteImages: (files: File[]) => void;
  onKeyCommand: (key: ComposerKey) => boolean;
}

// ComposerKey 是需要先交给输入框外层处理的按键（斜杠菜单导航）。
export type ComposerKey = "ArrowDown" | "ArrowUp" | "Enter" | "Tab" | "Escape";

// 扩展 API 的 composer 配置保持模块级稳定，避免每次渲染重建编辑器。
const composerExtension = defineExtension({
  name: "goink-chat-composer",
  nodes: [ChatQuoteNode],
  dependencies: [RichTextExtension, HistoryExtension],
  onError: (error: Error) => {
    throw error;
  },
});

function readPlainText(editor: LexicalEditor): string {
  return editor.getEditorState().read(() =>
    $getRoot()
      .getChildren()
      .map((child) => child.getTextContent())
      .join("\n"),
  );
}

function readQuotes(editor: LexicalEditor): QuoteData[] {
  return editor.getEditorState().read(() => {
    const quotes: QuoteData[] = [];
    const visit = (node: LexicalNode) => {
      if ($isChatQuoteNode(node)) {
        quotes.push(node.getData());
        return;
      }
      if ($isElementNode(node)) {
        node.getChildren().forEach(visit);
      }
    };
    $getRoot().getChildren().forEach(visit);
    return quotes;
  });
}

// $replaceWithText 在 update 上下文内执行，由命令分发调用。
function $replaceWithText(text: string) {
  const root = $getRoot();
  root.clear();
  const lines = text.split(/\r?\n/);
  if (lines.length === 0) {
    root.append($createParagraphNode());
    return;
  }
  for (const line of lines) {
    const paragraph = $createParagraphNode();
    if (line) paragraph.append($createTextNode(line));
    root.append(paragraph);
  }
  const last = root.getLastChild();
  if ($isElementNode(last)) last.selectEnd();
}

// $insertQuoteNode 在 update 上下文内执行，由命令分发调用。
function $insertQuoteNode(data: QuoteData) {
  const node = $createChatQuoteNode(data);
  const selection = $getSelection();
  if ($isRangeSelection(selection)) {
    selection.insertNodes([node]);
    return;
  }
  const root = $getRoot();
  let last = root.getLastChild();
  if (!$isElementNode(last)) {
    last = $createParagraphNode();
    root.append(last);
  }
  last.selectEnd().insertNodes([node]);
}

// dispatchInUpdate 保证命令在 update 上下文内执行，外部句柄调用才能立即生效。
function dispatchInUpdate<T>(
  editor: LexicalEditor,
  command: LexicalCommand<T>,
  payload: T,
) {
  editor.update(() => {
    editor.dispatchCommand(command, payload);
  });
}

// EditorBridge 在 LexicalExtensionComposer 内注册命令与监听，
// 并实现命令式句柄，让父组件无需了解 Lexical 内部结构。
function EditorBridge({
  innerRef,
  placeholder,
  disabled,
  onChange,
  onSubmit,
  onPasteImages,
  onKeyCommand,
}: Props & { innerRef: Ref<ComposerHandle> }) {
  const [editor] = useLexicalComposerContext();
  const [showPlaceholder, setShowPlaceholder] = useState(true);
  const callbacksRef = useRef({
    onChange,
    onSubmit,
    onPasteImages,
    onKeyCommand,
  });
  useEffect(() => {
    callbacksRef.current = { onChange, onSubmit, onPasteImages, onKeyCommand };
  }, [onChange, onSubmit, onPasteImages, onKeyCommand]);

  useImperativeHandle(
    innerRef,
    () => ({
      getText: () => readPlainText(editor),
      getQuotes: () => readQuotes(editor),
      getState: () => editor.getEditorState().toJSON(),
      isEmpty: () =>
        readPlainText(editor).trim() === "" && readQuotes(editor).length === 0,
      clear: () => {
        dispatchInUpdate(editor, SET_COMPOSER_TEXT_COMMAND, "");
      },
      focus: () => editor.focus(),
      setText: (text: string) => {
        dispatchInUpdate(editor, SET_COMPOSER_TEXT_COMMAND, text);
        editor.focus();
      },
      setDocFromText: (text: string) => {
        dispatchInUpdate(editor, SET_COMPOSER_TEXT_COMMAND, text);
      },
      setDocFromState: (state: unknown) => {
        try {
          editor.setEditorState(
            editor.parseEditorState(state as SerializedEditorState),
          );
        } catch {
          // 草稿与当前节点结构不兼容时保留空输入框，不阻塞用户输入
        }
      },
      insertQuote: (data: QuoteData) => {
        dispatchInUpdate(editor, INSERT_QUOTE_COMMAND, data);
      },
      updateQuoteNote: (id: string, note: string) => {
        dispatchInUpdate(editor, UPDATE_QUOTE_NOTE_COMMAND, { id, note });
      },
    }),
    [editor],
  );

  // 自定义命令：外部只发命令，真实变更逻辑集中在这里。
  useEffect(() => {
    const unregister = [
      editor.registerCommand(
        INSERT_QUOTE_COMMAND,
        (data) => {
          $insertQuoteNode(data);
          return true;
        },
        COMMAND_PRIORITY_EDITOR,
      ),
      editor.registerCommand(
        UPDATE_QUOTE_NOTE_COMMAND,
        ({ id, note }) => {
          const node = $nodesOfType(ChatQuoteNode).find(
            (candidate) => candidate.getData().id === id,
          );
          node?.setNote(note);
          return true;
        },
        COMMAND_PRIORITY_EDITOR,
      ),
      editor.registerCommand(
        SET_COMPOSER_TEXT_COMMAND,
        (text) => {
          $replaceWithText(text);
          return true;
        },
        COMMAND_PRIORITY_EDITOR,
      ),
    ];
    return () => {
      for (const unsubscribe of unregister) unsubscribe();
    };
  }, [editor]);

  useEffect(() => {
    useComposerBridgeStore.getState().setHandler({
      insertQuote: (data) => {
        dispatchInUpdate(editor, INSERT_QUOTE_COMMAND, data);
      },
      updateQuoteNote: (id, note) => {
        dispatchInUpdate(editor, UPDATE_QUOTE_NOTE_COMMAND, { id, note });
      },
    });
    return () => useComposerBridgeStore.getState().setHandler(null);
  }, [editor]);

  useEffect(() => {
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  useEffect(
    () =>
      editor.registerUpdateListener(({ editorState }) => {
        editorState.read(() => {
          const text = $getRoot()
            .getChildren()
            .map((child) => child.getTextContent())
            .join("\n");
          const quotes: QuoteData[] = [];
          const visit = (node: LexicalNode) => {
            if ($isChatQuoteNode(node)) {
              quotes.push(node.getData());
              return;
            }
            if ($isElementNode(node)) {
              node.getChildren().forEach(visit);
            }
          };
          $getRoot().getChildren().forEach(visit);
          setShowPlaceholder(text.trim() === "" && quotes.length === 0);
          callbacksRef.current.onChange(text, quotes);
        });
      }),
    [editor],
  );

  useEffect(() => {
    const dispatchKey = (key: ComposerKey, event: KeyboardEvent | null) => {
      if (!callbacksRef.current.onKeyCommand(key)) return false;
      event?.preventDefault();
      return true;
    };
    const unregister = [
      editor.registerCommand(
        KEY_ARROW_DOWN_COMMAND,
        (event) => dispatchKey("ArrowDown", event),
        COMMAND_PRIORITY_HIGH,
      ),
      editor.registerCommand(
        KEY_ARROW_UP_COMMAND,
        (event) => dispatchKey("ArrowUp", event),
        COMMAND_PRIORITY_HIGH,
      ),
      editor.registerCommand(
        KEY_TAB_COMMAND,
        (event) => dispatchKey("Tab", event),
        COMMAND_PRIORITY_HIGH,
      ),
      editor.registerCommand(
        KEY_ESCAPE_COMMAND,
        (event) => dispatchKey("Escape", event),
        COMMAND_PRIORITY_HIGH,
      ),
      editor.registerCommand(
        KEY_ENTER_COMMAND,
        (event) => {
          if (event?.shiftKey) return false;
          // 中文输入法上屏时的回车不触发发送
          if (event?.isComposing || editor.isComposing()) return false;
          if (dispatchKey("Enter", event)) return true;
          event?.preventDefault();
          callbacksRef.current.onSubmit();
          return true;
        },
        COMMAND_PRIORITY_HIGH,
      ),
    ];
    return () => {
      for (const unsubscribe of unregister) unsubscribe();
    };
  }, [editor]);

  useEffect(
    () =>
      editor.registerCommand(
        PASTE_COMMAND,
        (event) => {
          const clipboard =
            "clipboardData" in event
              ? (event.clipboardData as DataTransfer | null)
              : null;
          if (!clipboard) return false;
          const files = Array.from(clipboard.items)
            .filter(
              (item) => item.kind === "file" && item.type.startsWith("image/"),
            )
            .map((item) => item.getAsFile())
            .filter((file): file is File => file !== null);
          if (files.length > 0) {
            event.preventDefault();
            callbacksRef.current.onPasteImages(files);
            return true;
          }
          const text = clipboard.getData("text/plain");
          if (!text) return false;
          event.preventDefault();
          editor.update(() => {
            const selection = $getSelection();
            if ($isRangeSelection(selection)) selection.insertRawText(text);
          });
          return true;
        },
        COMMAND_PRIORITY_HIGH,
      ),
    [editor],
  );

  // 聊天输入只保留纯文本语义，格式化命令一律吞掉。
  useEffect(
    () =>
      editor.registerCommand(
        FORMAT_TEXT_COMMAND,
        () => true,
        COMMAND_PRIORITY_HIGH,
      ),
    [editor],
  );

  return (
    <div className="relative min-w-0 flex-1">
      <ContentEditable
        aria-label={placeholder}
        className="max-h-[180px] min-h-[28px] w-full overflow-y-auto bg-transparent px-2 py-2 text-sm leading-relaxed text-foreground outline-none"
      />
      {showPlaceholder && (
        <span className="pointer-events-none absolute left-2 right-2 top-2 select-none truncate text-sm leading-relaxed text-muted-foreground/50">
          {placeholder}
        </span>
      )}
    </div>
  );
}

const ChatRichInput = forwardRef<ComposerHandle, Props>(
  function ChatRichInput(props, ref) {
    return (
      <QuoteNovelContext.Provider value={props.novelId}>
        <LexicalExtensionComposer
          extension={composerExtension}
          contentEditable={null}
        >
          <EditorBridge {...props} innerRef={ref} />
        </LexicalExtensionComposer>
      </QuoteNovelContext.Provider>
    );
  },
);

export default ChatRichInput;
