import type { attachment, session } from "@/lib/wailsjs/go/models";
import type { QuoteData, SkillData } from "./composer/types";

// UserContextItem 是消息回显用的结构化上下文项。
// offset / placeholder 记录占位在正文中的位置，旧消息没有这两个字段，
// 展示时回退到「chip 在上、正文在下」。
export type UserContextItem =
  | { type: "quote"; offset?: number; placeholder?: string; data: QuoteData }
  | { type: "skill"; offset?: number; placeholder?: string; data: SkillData };

export interface SendResult {
  success: boolean;
  messageSaved: boolean;
  sessionId: string;
}

// 与 Go 端 internal/agent/events.go 的 AgentEventType 枚举一一对应
export enum AgentEventType {
  Thinking = 0,
  ThinkingDone = 1,
  Content = 2,
  ToolCall = 3,
  Usage = 4,
  Error = 5,
  Retrying = 6, // 可恢复错误重试中
  Compression = 7,
}

// AgentEvent 与 Go 端 AgentEvent 的 JSON 序列化一一对应
export interface AgentEvent {
  turn_id: number;
  sub_task_id?: string;
  seq?: number;
  type: AgentEventType;
  data?: string;
  tool_name?: string;
  tool_id?: string;
  phase?: string; // "selected" | "executing" | "awaiting_approval" | "completed" | "failed" | "loop_detected"
  tool_args?: Record<string, unknown>;
  success?: boolean;
  error?: string;
  display_text?: string;
  activity_kind?: string;
  metadata?: Record<string, unknown>;
  usage?: Record<string, unknown>;
  compression_phase?: string; // "compressing" | "done"
  summary?: string;
  attempt?: number; // EventRetrying 时：第几次重试（1-indexed）
  max_retries?: number; // EventRetrying 时：最大重试次数
  backoff_ms?: number; // EventRetrying 时：本次退避毫秒数
  clear_from_seq?: number; // EventRetrying 时：本轮 streamLoop 起点事件 seq（前端据此清空本轮 partial segments）
  timestamp: string;
}

// ToolStatus 是工具调用的生命周期状态，供 turn segment 与工具卡片共用。
export type ToolStatus =
  "executing" | "awaiting_approval" | "completed" | "failed" | "incomplete";

// TurnSegment 是 turn 内的一个片段：文本块、工具调用、子 Agent 或压缩标记
export interface TurnSegment {
  id: string;
  type: "text" | "tool" | "subagent" | "compression";
  content: string;
  thinkingContent: string;
  hasThinking: boolean;
  thinkingDone: boolean;
  isStreaming: boolean;
  // tool
  toolName: string;
  toolId: string;
  toolStatus: ToolStatus;
  displayText: string;
  activityKind: string;
  error: string;
  // approval
  approvalType?: string;
  approvalPayload?: Record<string, unknown>;
  // subagent
  status?: "streaming" | "done" | "failed" | "incomplete";
  agentType?: "memory" | "review";
  taskId?: string;
  segments?: TurnSegment[];
  finalText?: string;
  // compression
  compressionPhase?: "compressing" | "done" | "incomplete";
  // web_search / web_fetch 的富文本结果
  result?: Record<string, unknown>;
  // P2: 创建该 segment 时的事件 seq（实时流式用，>= 1）
  // rebuildTurns 创建的历史 segment 默认 0，永远不会被 EventRetrying 清空（clear_from_seq >= 1）
  firstSeq: number;
  // P1: 子 agent 重试状态（主 turn 用 Turn.retrying，子 agent segment 用此字段）
  // 仅 type='subagent' 的 segment 会用到，由 EventRetrying 携带 sub_task_id 时设置
  retrying?: {
    attempt: number;
    maxRetries: number;
    errorMessage: string;
  } | null;
  // P1: 子 agent 最终失败原因（由 EventError 携带 sub_task_id 时设置）
  // 与 retrying.errorMessage 的区别：retrying=null 后丢失，errorMessage 持久保留
  errorMessage?: string;
}

export function emptySegment(id: string): TurnSegment {
  return {
    id,
    type: "text",
    content: "",
    thinkingContent: "",
    hasThinking: false,
    thinkingDone: false,
    isStreaming: false,
    toolName: "",
    toolId: "",
    toolStatus: "executing",
    displayText: "",
    activityKind: "",
    error: "",
    firstSeq: 0,
  };
}

// filterSegmentsBySeq 清空本轮 streamLoop 已渲染的 partial segments。
// 规则：保留 firstSeq < clearFromSeq 的 segments（历史 + 前面轮）。
// - 历史 segments（rebuildTurns 创建）firstSeq=0，clearFromSeq >= 1，永远保留
// - 本轮 segments firstSeq >= clearFromSeq，被清空
// 后端 emit EventRetrying 时附带 clear_from_seq = streamStartSeq = *eventSeq + 1
export function filterSegmentsBySeq(
  segments: TurnSegment[],
  clearFromSeq: number,
): TurnSegment[] {
  return segments.filter((s) => s.firstSeq < clearFromSeq);
}

// Turn 是一次对话轮次：用户消息 + AI 回复的 segments
export interface Turn {
  id: string;
  turnId: number;
  userMessage: string;
  userImages?: attachment.Ref[];
  userContext?: UserContextItem[];
  userSentAt?: string;
  assistantSentAt?: string;
  segments: TurnSegment[];
  status:
    "streaming" | "done" | "error" | "system_interrupted" | "user_stopped";
  errorMessage?: string;
  compressionOnly?: boolean; // 纯压缩 turn（手动压缩），无用户消息
  retrying?: {
    // P2: 可恢复错误重试状态
    attempt: number; // 第几次重试（1-indexed）
    maxRetries: number; // 最大重试次数
    errorMessage: string; // 触发重试的错误信息
  } | null;
}

export function rebuildTurns(messages: session.Message[]): Turn[] {
  const turns: Turn[] = [];
  let current: Turn | null = null;
  let segCounter = 0;
  const subagentCache = new Map<string, TurnSegment>();

  for (const msg of messages) {
    // 中断标记：根据 event_type 区分用户停止和系统中断
    if (
      msg.event_type === "user_stopped" ||
      msg.event_type === "system_interrupted" ||
      msg.event_type === "error"
    ) {
      const target = turns.find((t) => t.turnId === msg.turn_id);
      if (target) {
        target.status = msg.event_type;
        target.errorMessage = msg.content;
      }
      continue;
    }

    // 压缩边界标记：独立成一个纯压缩 turn
    if (msg.event_type === "compression") {
      if (msg.agent_type !== "main" && msg.sub_task_id) {
        const cached = subagentCache.get(msg.sub_task_id);
        if (cached && cached.segments) {
          cached.segments.push({
            ...emptySegment(`seg_${segCounter++}`),
            type: "compression",
            compressionPhase: "done",
          });
        }
        continue;
      }
      if (current && current.turnId === msg.turn_id) {
        current.segments.push({
          ...emptySegment(`seg_${segCounter++}`),
          type: "compression",
          compressionPhase: "done",
        });
        continue;
      }
      turns.push({
        id: `comp_${msg.turn_id}`,
        turnId: msg.turn_id,
        userMessage: "",
        segments: [
          {
            ...emptySegment(`comp_${msg.turn_id}`),
            type: "compression",
            compressionPhase: "done",
          },
        ],
        status: "done",
        compressionOnly: true,
      });
      continue;
    }

    if (msg.role === "user") {
      const images = parseImages(msg.extra_metadata);
      const context = parseUserContext(msg.extra_metadata);
      current = {
        id: `hist_${msg.turn_id}`,
        turnId: msg.turn_id,
        userMessage: msg.content,
        ...(images.length > 0 ? { userImages: images } : {}),
        ...(context.length > 0 ? { userContext: context } : {}),
        ...(msg.created_at ? { userSentAt: msg.created_at } : {}),
        segments: [],
        status: "done",
      };
      turns.push(current);
    } else if (msg.role === "assistant") {
      // 子 Agent 消息：agent_type !== 'main' 且有 sub_task_id
      if (msg.agent_type !== "main" && msg.sub_task_id && current) {
        const subTaskId = msg.sub_task_id;
        const cached = subagentCache.get(subTaskId);
        const subSeg: TurnSegment =
          cached ??
          (() => {
            const seg: TurnSegment = {
              ...emptySegment(`seg_${segCounter++}`),
              type: "subagent",
              status: "done",
              agentType: (msg.agent_type as "memory" | "review") || "memory",
              taskId: subTaskId,
              segments: [],
              finalText: "",
            };
            // 不直接 push——等遇到 run_subagent tool_display 时插到正确位置
            subagentCache.set(subTaskId, seg);
            return seg;
          })();

        // 追加子 agent 的文本内容
        if (
          (msg.content || msg.thinking_content || msg.has_thinking) &&
          subSeg.segments
        ) {
          subSeg.segments.push({
            ...emptySegment(`seg_${segCounter++}`),
            type: "text",
            content: msg.content || "",
            thinkingContent: msg.thinking_content || "",
            hasThinking: msg.has_thinking || !!msg.thinking_content,
            thinkingDone: true,
            isStreaming: false,
          });
          if (msg.content) {
            subSeg.finalText =
              subSeg.finalText || ""
                ? subSeg.finalText + "\n" + msg.content
                : msg.content;
          }
        }

        // 子 agent 的工具调用
        const toolDisplays = parseToolDisplays(msg.extra_metadata);
        if (toolDisplays.length > 0 && subSeg.segments) {
          for (const td of toolDisplays) {
            const phase = td.phase as
              "completed" | "failed" | "executing" | undefined;
            subSeg.segments.push({
              ...emptySegment(`seg_${segCounter++}`),
              type: "tool",
              toolName: td.tool_name,
              toolId: td.tool_id,
              toolStatus:
                phase &&
                (phase === "executing" ||
                  phase === "completed" ||
                  phase === "failed")
                  ? phase
                  : "completed",
              displayText: td.display_text,
              activityKind: td.activity_kind,
              error: td.error || "",
            });
          }
        }
        continue;
      }

      // 主 Agent 消息
      if (!current) continue;

      if (msg.content?.trim() && msg.created_at) {
        current.assistantSentAt = msg.created_at;
      }

      const thinkingContent = msg.thinking_content || "";

      // 文本内容
      if (msg.content || thinkingContent || msg.has_thinking) {
        current.segments.push({
          ...emptySegment(`seg_${segCounter++}`),
          type: "text",
          content: msg.content || "",
          thinkingContent,
          hasThinking: msg.has_thinking || !!thinkingContent,
          thinkingDone: true,
          isStreaming: false,
        });
      }

      // 工具展示信息
      const toolDisplays = parseToolDisplays(msg.extra_metadata);
      for (const td of toolDisplays) {
        // run_subagent：在此位置插入子 Agent 卡片
        if (td.tool_name === "run_subagent") {
          const cached = subagentCache.get(td.tool_id);
          if (cached) {
            // P1: 从 tool_display 的 phase 修正 subagent segment 的 status
            // rebuildTurns 创建 subagent segment 时默认 status='done'，
            // 这里根据 run_subagent 的 phase 修正为 failed（历史回放保留失败状态）
            if (td.phase === "failed") {
              cached.status = "failed";
            }
            // 从 tool_display.error 恢复 errorMessage（历史回放）
            if (td.error) {
              cached.errorMessage = td.error;
            }
            current.segments.push(cached);
          }
          continue;
        }
        current.segments.push({
          ...emptySegment(`seg_${segCounter++}`),
          type: "tool",
          toolName: td.tool_name,
          toolId: td.tool_id,
          toolStatus:
            td.phase === "completed" ||
            td.phase === "failed" ||
            td.phase === "executing"
              ? td.phase
              : "completed",
          displayText: td.display_text || td.tool_name,
          activityKind: td.activity_kind || "",
          error: td.error || "",
          result: td.result,
        });
      }
    }
  }

  return turns;
}

interface ToolDisplay {
  tool_id: string;
  tool_name: string;
  display_text: string;
  activity_kind: string;
  phase: string;
  result?: Record<string, unknown>;
  error?: string;
}

function isQuoteData(value: unknown): value is QuoteData {
  const data = value as QuoteData | null;
  return (
    !!data &&
    typeof data.id === "string" &&
    typeof data.path === "string" &&
    typeof data.quote === "string"
  );
}

function isSkillData(value: unknown): value is SkillData {
  const data = value as SkillData | null;
  return (
    !!data &&
    typeof data.name === "string" &&
    typeof data.mode === "string" &&
    typeof data.content === "string"
  );
}

// parseUserContext 解析 user_context.items；旧消息只有 quote 且没有位置字段，
// 未知类型与损坏项直接跳过，不让一条脏数据挡住整条消息回显。
function parseUserContext(extraMetadata?: string): UserContextItem[] {
  if (!extraMetadata) return [];
  try {
    const items: unknown = JSON.parse(extraMetadata || "{}").user_context
      ?.items;
    if (!Array.isArray(items)) return [];
    const result: UserContextItem[] = [];
    for (const item of items) {
      if (!item || typeof item !== "object") continue;
      const raw = item as {
        type?: unknown;
        offset?: unknown;
        placeholder?: unknown;
        data?: unknown;
      };
      const offset = typeof raw.offset === "number" ? raw.offset : undefined;
      const placeholder =
        typeof raw.placeholder === "string" && raw.placeholder
          ? raw.placeholder
          : undefined;
      if (raw.type === "quote" && isQuoteData(raw.data)) {
        result.push({ type: "quote", offset, placeholder, data: raw.data });
      } else if (raw.type === "skill" && isSkillData(raw.data)) {
        result.push({ type: "skill", offset, placeholder, data: raw.data });
      }
    }
    return result;
  } catch {
    return [];
  }
}

function parseImages(extraMetadata?: string): attachment.Ref[] {
  try {
    const images: unknown = JSON.parse(extraMetadata || "{}").images;
    if (!Array.isArray(images)) return [];
    return images.filter(
      (image): image is attachment.Ref =>
        typeof image?.attachment_id === "string" &&
        (image.variant === "original" || image.variant === "standard-v1"),
    );
  } catch {
    return [];
  }
}

function parseToolDisplays(extraMetadata?: string): ToolDisplay[] {
  if (!extraMetadata) return [];
  try {
    const meta = JSON.parse(extraMetadata);
    if (meta.tool_displays && Array.isArray(meta.tool_displays)) {
      return meta.tool_displays as ToolDisplay[];
    }
    return [];
  } catch {
    return [];
  }
}
