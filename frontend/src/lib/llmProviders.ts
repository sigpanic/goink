export const PROVIDER_PROTOCOLS = [
  {
    adapterName: "openai_chat",
    label: "OpenAI Chat",
    providerType: "openai",
    endpoint: "https://api.example.com/v1/chat/completions",
  },
  {
    adapterName: "anthropic_messages",
    label: "Anthropic Messages",
    providerType: "anthropic",
    endpoint: "https://api.example.com/v1/messages",
  },
  {
    adapterName: "openai_responses",
    label: "OpenAI Responses",
    providerType: "openai",
    endpoint: "https://api.example.com/v1/responses",
  },
  {
    adapterName: "gemini_interactions",
    label: "Gemini Interactions",
    providerType: "google",
    endpoint: "https://api.example.com/v1/interactions",
  },
] as const;

export function protocolLabel(adapterName: string): string {
  return (
    PROVIDER_PROTOCOLS.find((p) => p.adapterName === adapterName)?.label ??
    adapterName
  );
}

// 自定义模型可声明的思考强度；顺序即默认优先级（第一个为模型默认值）。
const ALL_REASONING_LEVELS = [
  "none",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const;

const REASONING_LEVELS_BY_PROTOCOL: Record<string, readonly string[]> = {
  anthropic_messages: ["low", "medium", "high", "xhigh", "max"],
  gemini_interactions: ["minimal", "low", "medium", "high"],
  openai_responses: ["none", "low", "medium", "high", "xhigh", "max"],
};

// 未在协议表中列出的（如 openai_chat 中转）允许声明全部等级，由用户承担上游兼容性。
export function reasoningLevelsForProtocol(
  adapterName: string,
): readonly string[] {
  return REASONING_LEVELS_BY_PROTOCOL[adapterName] ?? ALL_REASONING_LEVELS;
}

export const REASONING_LEVEL_LABEL_KEYS: Record<string, string> = {
  none: "chat.noReasoning",
  minimal: "chat.minimalReasoning",
  low: "chat.lowReasoning",
  medium: "chat.mediumReasoning",
  high: "chat.highReasoning",
  xhigh: "chat.extraHighReasoning",
  max: "chat.maxReasoning",
};

// 输入名称和协议；同一实例出现在多个模型选项中时，不视为跨协议重名。
export function createProviderLabeler(
  providers: Iterable<readonly [name: string, adapterName: string]>,
): (name: string, adapterName: string) => string {
  const protocols = new Map<string, string>();
  const ambiguous = new Set<string>();
  for (const [name, adapterName] of providers) {
    if (protocols.has(name) && protocols.get(name) !== adapterName) {
      ambiguous.add(name);
    }
    protocols.set(name, adapterName);
  }
  return (name, adapterName) =>
    ambiguous.has(name) ? `${name} (${protocolLabel(adapterName)})` : name;
}

// 与后端 providerViewKey 的 url.PathEscape 保持一致；key 仅用于 UI，不反解析路由。
export function providerViewKey(adapterName: string, name: string): string {
  const escape = (value: string) =>
    encodeURIComponent(value)
      .replace(
        /[!'()*]/g,
        (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
      )
      .replace(/%(24|26|2B|3A|3D|40)/g, decodeURIComponent);
  return `${escape(adapterName)}/${escape(name)}`;
}
