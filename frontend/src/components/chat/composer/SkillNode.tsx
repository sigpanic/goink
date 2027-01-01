import type { ReactElement } from "react";
import {
  DecoratorNode,
  type LexicalEditor,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread,
} from "lexical";
import SkillChip from "./SkillChip";
import type { SkillData } from "./types";

export type SerializedChatSkillNode = Spread<
  { data: SkillData },
  SerializedLexicalNode
>;

// ChatSkillNode 是输入框内的内联技能节点：可以出现在句子任意位置，
// 方向键可跨过，退格一次删除整块。数据只存 SkillData，渲染交给 SkillChip。
export class ChatSkillNode extends DecoratorNode<ReactElement> {
  __data: SkillData;

  static getType(): string {
    return "goink-skill";
  }

  static clone(node: ChatSkillNode): ChatSkillNode {
    return new ChatSkillNode(node.__data, node.__key);
  }

  constructor(data: SkillData, key?: NodeKey) {
    super(key);
    this.__data = data;
  }

  getData(): SkillData {
    return this.__data;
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

  // 导出文本里保留占位，模型据此知道该位置对应下方注入的技能内容。
  getTextContent(): string {
    return `[skill ${this.__data.name}]`;
  }

  exportJSON(): SerializedChatSkillNode {
    return {
      ...super.exportJSON(),
      type: ChatSkillNode.getType(),
      data: this.__data,
    };
  }

  static importJSON(json: SerializedChatSkillNode): ChatSkillNode {
    return new ChatSkillNode(json.data);
  }

  decorate(editor: LexicalEditor): ReactElement {
    return (
      <SkillChip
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

export function $createChatSkillNode(data: SkillData): ChatSkillNode {
  return new ChatSkillNode(data);
}

export function $isChatSkillNode(node: unknown): node is ChatSkillNode {
  return node instanceof ChatSkillNode;
}
