import { Database, Folder, HardDrive, Layers, Settings2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { storage } from "@/lib/wailsjs/go/models";
import { formatBytes } from "./format";

interface Props {
  stats: storage.StorageStats;
}

export default function StorageSummary({ stats }: Props) {
  const { t } = useTranslation();

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
      <SummaryCard
        icon={<Folder className="h-4 w-4" />}
        label={t("settings.storage.dataDir")}
        value={formatBytes(stats.dataDirBytes)}
        detail={`${t("settings.storage.dataDirFree")} ${formatBytes(stats.dataDirFreeBytes)}`}
        title={stats.dataDir}
      />
      <SummaryCard
        icon={<Database className="h-4 w-4" />}
        label={t("settings.storage.mainDB")}
        value={formatBytes(stats.mainDBBytes)}
        detail={`${t("settings.storage.freePages")} ${formatBytes(stats.mainDBFreeBytes)}`}
      />
      <SummaryCard
        icon={<Layers className="h-4 w-4" />}
        label={t("settings.storage.vectorDB")}
        value={formatBytes(stats.vectorDB.fileBytes)}
        detail={t("settings.storage.vectorChunks", {
          count: stats.vectorDB.chunks,
        })}
        title={stats.vectorDB.path}
      />
      <SummaryCard
        icon={<HardDrive className="h-4 w-4" />}
        label={t("settings.storage.localData")}
        value={formatBytes(stats.localDataBytes)}
        title={stats.localDataDir}
      />
      <SummaryCard
        icon={<Settings2 className="h-4 w-4" />}
        label={t("settings.storage.configDir")}
        value={formatBytes(stats.configDirBytes)}
        title={stats.configDir}
      />
    </div>
  );
}

interface SummaryCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail?: string;
  title?: string;
}

function SummaryCard({ icon, label, value, detail, title }: SummaryCardProps) {
  return (
    <div
      className="min-w-0 rounded-lg border bg-muted/20 px-3 py-2.5"
      title={title}
    >
      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 text-base font-semibold tabular-nums">{value}</div>
      {detail && (
        <div className="mt-0.5 truncate text-[10px] text-muted-foreground">
          {detail}
        </div>
      )}
      {title && (
        <div className="mt-0.5 truncate text-[10px] text-muted-foreground/70">
          {title}
        </div>
      )}
    </div>
  );
}
