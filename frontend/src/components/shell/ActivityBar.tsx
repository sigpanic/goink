import { Fragment } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Library,
  List,
  FolderTree,
  Search,
  Settings,
  Globe,
  Users,
  MapPin,
  GitBranch,
  History,
  GitGraph,
  Eye,
  Wrench,
  Sparkles,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SidebarPanelId } from "@/types/panel";
import { usePanelStore } from "@/stores/usePanelStore";

interface Activity {
  id: SidebarPanelId;
  icon: LucideIcon;
  labelKey: string;
  disabled?: boolean;
}

// 按语义分三组：写作 / 设定 / 工具。组间用留白加一条极淡短线分隔，
// 而不是靠数数决定在哪插线——新增入口时不会打乱分组。
const ACTIVITY_GROUPS: Activity[][] = [
  [
    { id: "search", icon: Search, labelKey: "shell.search" },
    { id: "novels", icon: Library, labelKey: "shell.bookshelf" },
    { id: "chapters", icon: List, labelKey: "shell.chapters" },
    {
      id: "chapter-management",
      icon: FolderTree,
      labelKey: "shell.chapterManagement",
    },
  ],
  [
    { id: "preferences", icon: Settings, labelKey: "shell.preference" },
    { id: "novel-settings", icon: Globe, labelKey: "shell.novelSetting" },
    { id: "characters", icon: Users, labelKey: "shell.characters" },
    { id: "locations", icon: MapPin, labelKey: "shell.locations" },
    { id: "storyarcs", icon: GitBranch, labelKey: "shell.arcs" },
    { id: "timeline", icon: History, labelKey: "shell.timeline" },
    { id: "reader", icon: Eye, labelKey: "shell.readerView" },
  ],
  [
    { id: "git", icon: GitGraph, labelKey: "shell.gitHistory" },
    { id: "skills", icon: Wrench, labelKey: "shell.skills" },
    { id: "style-samples", icon: Sparkles, labelKey: "shell.extract" },
  ],
];

interface Props {
  onSelect: (id: SidebarPanelId) => void;
}

export default function ActivityBar({ onSelect }: Props) {
  const { t } = useTranslation();
  const activeId = usePanelStore((s) => s.sidebarPanel ?? s.activePanel);

  return (
    <nav className="w-[52px] flex flex-col items-center py-2.5 gap-0.5 bg-sidebar select-none cursor-default shrink-0">
      {ACTIVITY_GROUPS.map((group, groupIndex) => (
        <Fragment key={group[0].id}>
          {groupIndex > 0 && (
            <div className="w-5 h-px bg-border-strong/60 my-2 shrink-0" />
          )}
          {group.map((a) => {
            const isActive = a.id === activeId;
            return (
              <button
                key={a.id}
                disabled={a.disabled}
                onClick={() => onSelect(a.id)}
                title={`${t(a.labelKey)}${a.disabled ? t("shell.comingSoon") : ""}`}
                className={`w-9 h-9 flex items-center justify-center rounded-[9px] transition-colors
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
                  ${
                    a.disabled
                      ? "text-subtle-foreground/40 cursor-not-allowed"
                      : isActive
                        ? "text-primary bg-primary-soft"
                        : "text-muted-foreground hover:text-foreground hover:bg-hover"
                  }`}
              >
                <a.icon className="w-[18px] h-[18px]" />
              </button>
            );
          })}
        </Fragment>
      ))}
    </nav>
  );
}
