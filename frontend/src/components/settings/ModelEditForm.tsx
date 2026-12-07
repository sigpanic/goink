import { useState } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { adapter } from "@/lib/wailsjs/go/models";
import {
  REASONING_LEVEL_LABEL_KEYS,
  reasoningLevelsForProtocol,
} from "@/lib/llmProviders";

interface Props {
  model: adapter.ModelInfo;
  adapterName: string;
  onChange: (patch: Partial<adapter.ModelInfo>) => void;
  onSave: () => void;
  onCancel: () => void;
  title?: string;
}

export default function ModelEditForm({
  model,
  adapterName,
  onChange,
  onSave,
  onCancel,
  title,
}: Props) {
  const { t } = useTranslation();
  const [error, setError] = useState("");
  const reasoningLevels = reasoningLevelsForProtocol(adapterName);

  const handleSave = () => {
    if (!model.id.trim()) {
      setError(t("settings.modelIdRequired"));
      return;
    }
    if (!model.name.trim()) {
      setError(t("settings.modelNameRequired"));
      return;
    }
    if (!model.context_window || model.context_window <= 0) {
      setError(t("settings.contextWindowPositive"));
      return;
    }
    if (!model.max_output_tokens || model.max_output_tokens <= 0) {
      setError(t("settings.maxOutputPositive"));
      return;
    }
    setError("");
    onSave();
  };

  const handleChange = (patch: Partial<adapter.ModelInfo>) => {
    setError("");
    onChange(patch);
  };

  const toggleReasoningLevel = (level: string) => {
    const selected = new Set(model.reasoning_levels ?? []);
    if (selected.has(level)) selected.delete(level);
    else selected.add(level);
    // 按协议固定顺序保存，首个等级即模型默认值。
    handleChange({
      reasoning_levels: reasoningLevels.filter((item) => selected.has(item)),
    });
  };

  return (
    <div className="border rounded-md p-3 space-y-2">
      {title && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium">{title}</span>
          <button
            onClick={onCancel}
            className="text-muted-foreground hover:text-destructive"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <div>
        <label className="text-xs text-muted-foreground mb-0.5 block">
          {t("settings.modelId")}
        </label>
        <input
          aria-label={t("settings.modelId")}
          value={model.id}
          onChange={(e) => handleChange({ id: e.target.value })}
          className="w-full h-8 rounded-md border bg-background px-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        />
      </div>
      <div>
        <label className="text-xs text-muted-foreground mb-0.5 block">
          {t("common.name")}
        </label>
        <input
          aria-label={t("common.name")}
          value={model.name}
          onChange={(e) => handleChange({ name: e.target.value })}
          className="w-full h-8 rounded-md border bg-background px-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-muted-foreground mb-0.5 block">
            {t("settings.contextWindow")}
          </label>
          <input
            aria-label={t("settings.contextWindow")}
            type="number"
            value={model.context_window || ""}
            onChange={(e) =>
              handleChange({
                context_window: parseInt(e.target.value, 10) || 0,
              })
            }
            className="w-full h-8 rounded-md border bg-background px-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-0.5 block">
            {t("settings.maxOutput")}
          </label>
          <input
            aria-label={t("settings.maxOutput")}
            type="number"
            value={model.max_output_tokens || ""}
            onChange={(e) =>
              handleChange({
                max_output_tokens: parseInt(e.target.value, 10) || 0,
              })
            }
            className="w-full h-8 rounded-md border bg-background px-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        </div>
      </div>
      <div className="text-xs text-muted-foreground">
        {t("settings.modelDefaultValues")}
      </div>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-1 text-xs">
          <input
            type="checkbox"
            checked={model.supports_thinking}
            onChange={(e) =>
              handleChange(
                e.target.checked
                  ? { supports_thinking: true }
                  : { supports_thinking: false, reasoning_levels: [] },
              )
            }
            className="rounded"
          />
          {t("settings.supportDeepThinking")}
        </label>
        <label className="flex items-center gap-1 text-xs">
          <input
            type="checkbox"
            checked={model.supports_vision}
            onChange={(e) =>
              handleChange({ supports_vision: e.target.checked })
            }
            className="rounded"
          />
          {t("settings.vision")}
        </label>
      </div>
      {model.supports_thinking && (
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            {t("settings.reasoningLevels")}
          </label>
          <div className="flex flex-wrap gap-3">
            {reasoningLevels.map((level) => (
              <label key={level} className="flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  aria-label={t(REASONING_LEVEL_LABEL_KEYS[level] ?? level)}
                  checked={model.reasoning_levels?.includes(level) ?? false}
                  onChange={() => toggleReasoningLevel(level)}
                  className="rounded"
                />
                {t(REASONING_LEVEL_LABEL_KEYS[level] ?? level)}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t("settings.reasoningLevelsHint")}
          </p>
        </div>
      )}
      {error && <div className="text-xs text-red-500">{error}</div>}
      <div className="flex justify-end gap-2 pt-1">
        <button
          onClick={onCancel}
          className="h-8 px-3 rounded-md border text-xs text-muted-foreground"
        >
          {t("common.cancel")}
        </button>
        <button
          onClick={handleSave}
          className="h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs"
        >
          {t("common.confirm")}
        </button>
      </div>
    </div>
  );
}
