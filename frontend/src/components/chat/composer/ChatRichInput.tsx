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
  $isTextNode,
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
  ChatSkillNode,
  $createChatSkillNode,
  $isChatSkillNode,
} from "./SkillNode";
import {
  INSERT_QUOTE_COMMAND,
  INSERT_SKILL_COMMAND,
  SET_COMPOSER_TEXT_COMMAND,
  UPDATE_QUOTE_NOTE_COMMAND,
} from "./commands";
import type {
  ComposerDoc,
  ComposerHandle,
  ComposerItem,
  QuoteData,
  SkillData,
} from "./types";
import { useComposerBridgeStore } from "@/stores/useComposerBridgeStore";
import { QuoteNovelContext } from "./QuoteNovelContext";

interface Props {
  novelId: number;
  placeholder: string;
  disabled: boolean;
  onChange: (text: string, items: ComposerItem[]) => void;
  onSlashQuery: (query: string | null) => void;
  onSubmit: () => void;
  onPasteImages: (files: File[]) => void;
  onKeyCommand: (key: ComposerKey) => boolean;
}

// ComposerKey 是需要先交给输入框外层处理的按键（斜杠菜单导航）。
export type ComposerKey = "ArrowDown" | "ArrowUp" | "Enter" | "Tab" | "Escape";

// 扩展 API 的 composer 配置保持模块级稳定，避免每次渲染重建编辑器。
const composerExtension = defineExtension({
  name: "goink-chat-composer",
  nodes: [ChatQuoteNode, ChatSkillNode],
  dependencies: [RichTextExtension, HistoryExtension],
  onError: (error: Error) => {
    throw error;
  },
});

// $readDoc 在 read 上下文内遍历文档，得到纯文本与各节点的占位位置。
// offset 与后端校验一致，按 Unicode 码点计数；顶层段落之间补一个换行。
function $readDoc(): ComposerDoc {
  const items: ComposerItem[] = [];
  let text = "";
  let offset = 0;

  const visit = (node: LexicalNode) => {
    if ($isElementNode(node)) {
      node.getChildren().forEach(visit);
      return;
    }
    const content = node.getTextContent();
    if ($isChatQuoteNode(node)) {
      items.push({
        type: "quote",
        offset,
        placeholder: content,
        data: node.getData(),
      });
    } else if ($isChatSkillNode(node)) {
      items.push({
        type: "skill",
        offset,
        placeholder: content,
        data: node.getData(),
      });
    }
    text += content;
    offset += [...content].length;
  };

  $getRoot()
    .getChildren()
    .forEach((block, blockIndex) => {
      if (blockIndex > 0) {
        text += "\n";
        offset += 1;
      }
      visit(block);
    });

  // 只去掉尾部空行：前导空白属于用户输入，保留它才能让 offset 与正文对齐。
  return { text: text.trimEnd(), items };
}

function readDoc(editor: LexicalEditor): ComposerDoc {
  return editor.getEditorState().read(() => $readDoc());
}

// $readSlashQuery 返回光标前 /query 的 query 部分；不满足触发条件时返回 null。
// 要求 / 前是行首或空白，避免把 url、路径里的斜杠当成命令入口。
function $readSlashQuery(): string | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;
  const anchor = selection.anchor;
  if (anchor.type !== "text") return null;
  const node = anchor.getNode();
  if (!$isTextNode(node)) return null;
  const before = node.getTextContent().slice(0, anchor.offset);
  const slash = before.lastIndexOf("/");
  if (slash < 0) return null;
  const query = before.slice(slash + 1);
  if (query.includes(" ") || query.includes("\n")) return null;
  const prev = before[slash - 1];
  if (prev !== undefined && !/\s/.test(prev)) return null;
  return query;
}

// $removeSlashQuery 删除光标前的 /query，选中命令后由插入流程调用。
function $removeSlashQuery() {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return;
  const anchor = selection.anchor;
  if (anchor.type !== "text") return;
  const node = anchor.getNode();
  if (!$isTextNode(node)) return;
  const before = node.getTextContent().slice(0, anchor.offset);
  const slash = before.lastIndexOf("/");
  if (slash < 0) return;
  const query = before.slice(slash + 1);
  if (query.includes(" ")) return;
  const prev = before[slash - 1];
  if (prev !== undefined && !/\s/.test(prev)) return;
  node.spliceText(slash, query.length + 1, "");
}

// $nextQuoteIndex 取当前消息已有引用的最大编号 +1；清空输入框后自然从 1 重新开始。
function $nextQuoteIndex(): number {
  let max = 0;
  for (const node of $nodesOfType(ChatQuoteNode)) {
    const index = node.getData().index ?? 0;
    if (index > max) max = index;
  }
  return max + 1;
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

// $insertNode 把节点插到当前选区；没有选区时落到文末。
function $insertNode(node: LexicalNode) {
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

// $insertQuoteNode 在 update 上下文内执行，未带编号时按当前最大值分配。
function $insertQuoteNode(data: QuoteData) {
  const index = data.index && data.index > 0 ? data.index : $nextQuoteIndex();
  $insertNode($createChatQuoteNode({ ...data, index }));
}

// $insertSkillNode 先删掉触发菜单的 /query，再插入技能节点。
function $insertSkillNode(data: SkillData) {
  $removeSlashQuery();
  $insertNode($createChatSkillNode(data));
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
  onSlashQuery,
  onSubmit,
  onPasteImages,
  onKeyCommand,
}: Props & { innerRef: Ref<ComposerHandle> }) {
  const [editor] = useLexicalComposerContext();
  const [showPlaceholder, setShowPlaceholder] = useState(true);
  const callbacksRef = useRef({
    onChange,
    onSlashQuery,
    onSubmit,
    onPasteImages,
    onKeyCommand,
  });
  useEffect(() => {
    callbacksRef.current = {
      onChange,
      onSlashQuery,
      onSubmit,
      onPasteImages,
      onKeyCommand,
    };
  }, [onChange, onSlashQuery, onSubmit, onPasteImages, onKeyCommand]);

  useImperativeHandle(
    innerRef,
    () => ({
      getDoc: () => readDoc(editor),
      getState: () => editor.getEditorState().toJSON(),
      isEmpty: () => {
        const doc = readDoc(editor);
        return doc.text.trim() === "" && doc.items.length === 0;
      },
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
      insertSkill: (data: SkillData) => {
        dispatchInUpdate(editor, INSERT_SKILL_COMMAND, data);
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
        INSERT_SKILL_COMMAND,
        (data) => {
          $insertSkillNode(data);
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
          const doc = $readDoc();
          setShowPlaceholder(doc.text.trim() === "" && doc.items.length === 0);
          callbacksRef.current.onChange(doc.text, doc.items);
          callbacksRef.current.onSlashQuery($readSlashQuery());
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
