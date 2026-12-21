import { Loader2, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { storage } from "@/lib/wailsjs/go/models";
import { formatBytes, formatPercent } from "./format";

const SEGMENTS = [
  {
    key: "contentBytes",
    labelKey: "settings.storage.content",
    color: "var(--storage-novels)",
  },
  {
    key: "gitBytes",
    labelKey: "settings.storage.git",
    color: "var(--storage-backups)",
  },
  {
    key: "assetBytes",
    labelKey: "settings.storage.assets",
    color: "var(--storage-models)",
  },
  {
    key: "otherBytes",
    labelKey: "settings.storage.other",
    color: "var(--storage-other)",
  },
] as const;

interface Props {
  novels: storage.NovelStorage[];
  rebuildingID: number | null;
  onRebuild: (novel: storage.NovelStorage) => void;
}

export default function NovelStorageList({
  novels,
  rebuildingID,
  onRebuild,
}: Props) {
  const { t } = useTranslation();
  if (novels.length === 0) {
    return (
      <div className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
        {t("settings.storage.noNovels")}
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {novels.map((novel) => {
        const rebuilding = rebuildingID === novel.id;
        const title = novel.title || `#${novel.id}`;
        return (
          <div
            key={novel.id}
            className="rounded-lg border bg-muted/10 px-3 py-2.5"
          >
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-xs font-medium">
                {title}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {formatBytes(novel.totalBytes)}
              </span>
              <button
                onClick={() => onRebuild(novel)}
                disabled={rebuildingID !== null}
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border px-2 text-[11px] transition-colors hover:bg-muted disabled:opacity-50"
              >
                {rebuilding ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RefreshCw className="h-3 w-3" />
                )}
                {rebuilding
                  ? t("settings.storage.rebuilding")
                  : t("settings.storage.rebuild")}
              </button>
            </div>

            <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-muted">
              {SEGMENTS.map((segment) => {
                const bytes = novel[segment.key];
                if (bytes <= 0) return null;
                return (
                  <div
                    key={segment.key}
                    style={{
                      width: `${(bytes / Math.max(novel.totalBytes, 1)) * 100}%`,
                      backgroundColor: segment.color,
                    }}
                  />
                );
              })}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground">
              {SEGMENTS.map((segment) => (
                <span
                  key={segment.key}
                  className="inline-flex items-center gap-1"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: segment.color }}
                  />
                  {t(segment.labelKey)}{" "}
                  {formatPercent(novel[segment.key], novel.totalBytes)}
                </span>
              ))}
              {novel.vectorChunks > 0 && (
                <span className="ml-auto inline-flex items-center gap-1">
                  {t("settings.storage.vector")}{" "}
                  {t("settings.storage.vectorChunks", {
                    count: novel.vectorChunks,
                  })}{" "}
                  · {formatBytes(novel.vectorBytes)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
