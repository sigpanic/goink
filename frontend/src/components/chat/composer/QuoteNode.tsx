import type { ReactElement } from "react";
import {
  DecoratorNode,
  type LexicalEditor,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread,
} from "lexical";
import QuoteChip from "./QuoteChip";
import type { QuoteData } from "./types";

export type SerializedChatQuoteNode = Spread<
  { data: QuoteData },
  SerializedLexicalNode
>;

// ChatQuoteNode 是输入框内的内联引用节点：和文字混排，方向键可跨过，
// 退格一次删除整块。数据只存 QuoteData，渲染交给 QuoteChip。
export class ChatQuoteNode extends DecoratorNode<ReactElement> {
  __data: QuoteData;

  static getType(): string {
    return "goink-quote";
  }

  static clone(node: ChatQuoteNode): ChatQuoteNode {
    return new ChatQuoteNode(node.__data, node.__key);
  }

  constructor(data: QuoteData, key?: NodeKey) {
    super(key);
    this.__data = data;
  }

  getData(): QuoteData {
    return this.__data;
  }

  // setNote 供批注浮层更新引用块，节点数据变化会触发装饰节点重渲染。
  setNote(note: string): void {
    const writable = this.getWritable();
    writable.__data = { ...writable.__data, note };
  }

  createDOM(): HTMLElement {
    const span = document.createElement("span");
    span.className = "inline-block max-w-full align-middle";
    return span;
  }

  updateDOM(): false {
    return false;
  }

  isInline(): true {
    return true;
  }

  isKeyboardSelectable(): true {
    return true;
  }

  // 引用内容不参与纯文本统计，斜杠命令判定与发送内容只取用户输入的文字。
  getTextContent(): string {
    return "";
  }

  exportJSON(): SerializedChatQuoteNode {
    return {
      ...super.exportJSON(),
      type: ChatQuoteNode.getType(),
      data: this.__data,
    };
  }

  static importJSON(json: SerializedChatQuoteNode): ChatQuoteNode {
    return new ChatQuoteNode(json.data);
  }

  decorate(editor: LexicalEditor): ReactElement {
    return (
      <QuoteChip
        data={this.__data}
        onRemove={() => {
          editor.update(() => {
            this.remove();
          });
        }}
      />
    );
  }
}

export function $createChatQuoteNode(data: QuoteData): ChatQuoteNode {
  return new ChatQuoteNode(data);
}

export function $isChatQuoteNode(node: unknown): node is ChatQuoteNode {
  return node instanceof ChatQuoteNode;
}
