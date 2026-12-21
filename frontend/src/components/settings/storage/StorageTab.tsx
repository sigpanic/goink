import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { VacuumMainDB } from "@/lib/wailsjs/go/app/App";
import { storageKeys } from "@/lib/queryKeys";
import { toastError, toastSuccess } from "@/utils/toast";
import { toErrorMessage } from "@/utils/error";
import { useRebuildNovelIndex } from "../useRebuildNovelIndex";
import NovelStorageList from "./NovelStorageList";
import StackedBar, { type BarSegment } from "./StackedBar";
import StorageSummary from "./StorageSummary";
import { formatBytes, formatPercent } from "./format";
import { useStorageStats } from "./useStorageStats";
import type { storage } from "@/lib/wailsjs/go/models";

const CATEGORY_META: Record<string, { labelKey: string; color: string }> = {
  novels: {
    labelKey: "settings.storage.categories.novels",
    color: "var(--storage-novels)",
  },
  backups: {
    labelKey: "settings.storage.categories.backups",
    color: "var(--storage-backups)",
  },
  models: {
    labelKey: "settings.storage.categories.models",
    color: "var(--storage-models)",
  },
  runtime: {
    labelKey: "settings.storage.categories.runtime",
    color: "var(--storage-runtime)",
  },
  attachments: {
    labelKey: "settings.storage.categories.attachments",
    color: "var(--storage-attachments)",
  },
  main_db: {
    labelKey: "settings.storage.categories.main_db",
    color: "var(--storage-main-db)",
  },
  logs: {
    labelKey: "settings.storage.categories.logs",
    color: "var(--storage-logs)",
  },
  user: {
    labelKey: "settings.storage.categories.user",
    color: "var(--storage-user)",
  },
  other: {
    labelKey: "settings.storage.categories.other",
    color: "var(--storage-other)",
  },
};

const MAIN_DB_ACTIVE_COLOR = "var(--storage-main-db)";
const MAIN_DB_FREE_COLOR = "var(--storage-other)";
const MAIN_DB_WAL_COLOR = "var(--storage-wal)";

export default function StorageTab() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const statsQuery = useStorageStats();
  const rebuildMutation = useRebuildNovelIndex();
  const [rebuildingID, setRebuildingID] = useState<number | null>(null);

  const vacuumMutation = useMutation({
    mutationFn: VacuumMainDB,
    onSuccess: (result) => {
      if (result.Skipped) {
        toastSuccess(t("settings.storage.vacuumSkipped"));
      } else {
        toastSuccess(
          t("settings.storage.vacuumSuccess", {
            pages: result.FreelistBefore,
          }),
        );
      }
      void queryClient.invalidateQueries({ queryKey: storageKeys.all });
    },
    onError: (err) => {
      toastError(toErrorMessage(err, t("settings.storage.vacuumFailed")));
    },
  });

  async function handleRebuild(novel: storage.NovelStorage) {
    setRebuildingID(novel.id);
    try {
      await rebuildMutation.mutateAsync(novel.id);
      toastSuccess(
        t("settings.storage.rebuildSuccess", {
          title: novel.title || `#${novel.id}`,
        }),
      );
      await queryClient.invalidateQueries({ queryKey: storageKeys.all });
    } catch (err) {
      toastError(toErrorMessage(err, t("settings.storage.rebuildFailed")));
    } finally {
      setRebuildingID(null);
    }
  }

  const stats = statsQuery.data;
  const categorySegments: BarSegment[] = (stats?.categories ?? [])
    .map((category) => {
      const meta = CATEGORY_META[category.key] ?? {
        labelKey: category.key,
        color: CATEGORY_META.other.color,
      };
      return {
        key: category.key,
        label: t(meta.labelKey),
        bytes: category.bytes,
        color: meta.color,
      };
    })
    .sort((a, b) => b.bytes - a.bytes);

  // 活跃页只按主文件算（page_count - freelist）；WAL/SHM 是独立的磁盘占用，
  // 单独作为一段展示，否则「活跃」会被 WAL 撑大，和「空闲可回收」口径打架。
  const mainDBActive = stats
    ? Math.max(stats.mainDBPageBytes - stats.mainDBFreeBytes, 0)
    : 0;
  const mainDBWALBytes = stats
    ? Math.max(stats.mainDBBytes - stats.mainDBPageBytes, 0)
    : 0;
  const mainDBSegments: BarSegment[] = stats
    ? [
        {
          key: "active",
          label: t("settings.storage.active"),
          bytes: mainDBActive,
          color: MAIN_DB_ACTIVE_COLOR,
        },
        {
          key: "free",
          label: t("settings.storage.freePages"),
          bytes: stats.mainDBFreeBytes,
          color: MAIN_DB_FREE_COLOR,
        },
        {
          key: "wal",
          label: t("settings.storage.wal"),
          bytes: mainDBWALBytes,
          color: MAIN_DB_WAL_COLOR,
        },
      ]
    : [];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium">{t("settings.storage.title")}</h3>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {t("settings.storage.desc")}
          </p>
        </div>
        <button
          onClick={() => void statsQuery.refetch()}
          disabled={statsQuery.isFetching}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-3 text-xs transition-colors hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${statsQuery.isFetching ? "animate-spin" : ""}`}
          />
          {t("settings.storage.refresh")}
        </button>
      </div>

      {statsQuery.isLoading && (
        <div className="flex flex-1 items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t("settings.storage.loading")}
        </div>
      )}

      {statsQuery.isError && !statsQuery.isLoading && (
        <div className="rounded-lg border border-dashed p-6 text-center">
          <p className="text-xs text-muted-foreground">
            {t("settings.storage.loadFailed")}
          </p>
          <button
            onClick={() => void statsQuery.refetch()}
            className="mt-3 inline-flex h-8 items-center rounded-md border px-3 text-xs hover:bg-muted"
          >
            {t("settings.storage.retry")}
          </button>
        </div>
      )}

      {stats && !statsQuery.isLoading && (
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
          <StorageSummary stats={stats} />

          <section className="space-y-2">
            <SectionTitle>{t("settings.storage.dataDir")}</SectionTitle>
            <StackedBar
              segments={categorySegments}
              total={stats.dataDirBytes}
            />
            <div className="flex flex-wrap gap-x-3 gap-y-1.5">
              {categorySegments
                .filter((segment) => segment.bytes > 0)
                .map((segment) => (
                  <span
                    key={segment.key}
                    className="inline-flex items-center gap-1.5 text-[10px] text-muted-foreground"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: segment.color }}
                    />
                    {segment.label}
                    <span className="tabular-nums">
                      {formatBytes(segment.bytes)} ·{" "}
                      {formatPercent(segment.bytes, stats.dataDirBytes)}
                    </span>
                  </span>
                ))}
            </div>
          </section>

          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <SectionTitle>{t("settings.storage.mainDB")}</SectionTitle>
              <button
                onClick={() => vacuumMutation.mutate()}
                disabled={
                  stats.mainDBFreeBytes <= 0 || vacuumMutation.isPending
                }
                className="inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] transition-colors hover:bg-muted disabled:opacity-50"
              >
                {vacuumMutation.isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RefreshCw className="h-3 w-3" />
                )}
                {vacuumMutation.isPending
                  ? t("settings.storage.vacuuming")
                  : t("settings.storage.vacuum")}
              </button>
            </div>
            <StackedBar segments={mainDBSegments} total={stats.mainDBBytes} />
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
              <span>
                {t("settings.storage.active")} {formatBytes(mainDBActive)}
              </span>
              <span>
                {t("settings.storage.freePages")}{" "}
                {formatBytes(stats.mainDBFreeBytes)}
              </span>
              {stats.mainDBFreeBytes <= 0 && (
                <span>{t("settings.storage.noFreePages")}</span>
              )}
              {mainDBWALBytes > 0 && (
                <span>
                  {t("settings.storage.wal")} {formatBytes(mainDBWALBytes)}
                </span>
              )}
              <span>
                {t("settings.storage.messages")}{" "}
                {formatBytes(stats.messagesBytes)}
              </span>
              <span>
                {t("settings.storage.operationLog")}{" "}
                {formatBytes(stats.operationLogBytes)}
              </span>
              <span>
                {t("settings.storage.other")}{" "}
                {formatBytes(stats.otherMainDBBytes)}
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground/80">
              {t("settings.storage.vacuumHint")}
            </p>
          </section>

          <section className="space-y-2">
            <SectionTitle>{t("settings.storage.vectorDB")}</SectionTitle>
            <div className="rounded-lg border bg-muted/20 px-3 py-2.5">
              <div
                className="truncate font-mono text-[10px] text-muted-foreground"
                title={stats.vectorDB.path}
              >
                {stats.vectorDB.path}
              </div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                <span>{formatBytes(stats.vectorDB.fileBytes)}</span>
                <span>
                  {t("settings.storage.vectorChunks", {
                    count: stats.vectorDB.chunks,
                  })}
                </span>
                <span>
                  {t("settings.storage.vectorEstimate", {
                    size: formatBytes(stats.vectorDB.estimatedBytes),
                  })}
                </span>
              </div>
            </div>
          </section>

          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <SectionTitle>{t("settings.storage.novels")}</SectionTitle>
              <span className="text-[10px] text-muted-foreground">
                {t("settings.storage.novelCount", {
                  count: stats.novels.length,
                })}
              </span>
            </div>
            <NovelStorageList
              novels={stats.novels}
              rebuildingID={rebuildingID}
              onRebuild={(novel) => void handleRebuild(novel)}
            />
          </section>
        </div>
      )}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="text-xs font-medium text-muted-foreground">{children}</h4>
  );
}
