import {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useRef,
} from "react";
import { useTranslation } from "react-i18next";
import type { imp, novel } from "@/lib/wailsjs/go/models";
import ActivityBar from "@/components/shell/ActivityBar";
import StatusBar from "@/components/shell/StatusBar";
import WindowControls from "@/components/shell/WindowControls";
import SidePanel from "@/components/sidebar/SidePanel";
import ContentPanel, {
  type ContentPanelHandle,
} from "@/components/content/ContentPanel";
import CharacterListView from "@/components/character/CharacterListView";
import LocationListView from "@/components/location/LocationListView";
import ArcListView from "@/components/storyarc/ArcListView";
import TimelineView from "@/components/timeline/TimelineView";
import ReaderView from "@/components/reader/ReaderView";
import PreferenceView from "@/components/preference/PreferenceView";
import NovelSettingView from "@/components/novel-setting/NovelSettingView";
import ChapterManagementView from "@/components/chapter-management/ChapterManagementView";
import BookshelfView from "@/components/novel/BookshelfView";
import NovelDialogs from "@/components/novel/NovelDialogs";
import ImportProgressDialog from "@/components/novel/ImportProgressDialog";
import ChatPanel from "@/components/chat/ChatPanel";
import GitHubLink from "@/components/shell/GitHubLink";
import SettingsDialog from "@/components/settings/SettingsDialog";
import HelpDialog from "@/components/help/HelpDialog";
import ProfileView from "@/components/profile/ProfileView";
import AnnualReportOverlays from "@/components/annual-report/AnnualReportOverlays";
import { useAnnualReportEntry } from "@/components/annual-report/useAnnualReportEntry";
import GitCommitView from "@/components/git/GitCommitView";
import ExtractWorkspaceView from "@/components/extract/ExtractWorkspaceView";
import UpdateDialog from "@/components/update/UpdateDialog";
import ErrorBoundary from "@/components/shared/ErrorBoundary";
import { GetPlatform, ApproveTool } from "@/lib/wailsjs/go/app/App";
import {
  Settings,
  User,
  HelpCircle,
  Moon,
  Sun,
  Monitor,
  ChevronRight,
} from "lucide-react";
import { WindowToggleMaximise } from "@/lib/wailsjs/runtime/runtime";
import Logo from "@/components/Logo";
import { useThemeStore, type ThemePreference } from "@/stores/useThemeStore";
import { useLayoutState } from "@/hooks/useLayoutState";
import { useWindowState } from "@/hooks/useWindowState";
import { useImportNovel } from "@/hooks/useImportNovel";
import type { PanelId, SidebarPanelId } from "@/types/panel";
import { usePanelStore } from "@/stores/usePanelStore";
import { useFocusStore } from "@/stores/useFocusStore";
import { useEditorStore } from "@/stores/useEditorStore";
import { useEditorTabsStore } from "@/components/content/useEditorTabsStore";
import { useGitStore } from "@/components/git/useGitStore";
import { useNovels } from "@/components/novel/useNovels";
import { useNovelStore } from "@/components/novel/useNovelStore";
import { useCreateNovel } from "@/components/novel/useCreateNovel";
import { useSaveCover } from "@/components/novel/useSaveCover";
import { novelKeys } from "@/lib/queryKeys";
import { useQueryClient } from "@tanstack/react-query";
import { toastError } from "@/utils/toast";
import { toErrorMessage } from "@/utils/error";
import { useUpdateCheck } from "@/components/update/useUpdateCheck";
import { useContentNavigation } from "./workspace/useContentNavigation";
import { useAIFileCacheInvalidation } from "./workspace/useAIFileCacheInvalidation";
import { useCreativeActivity } from "./workspace/useCreativeActivity";
import { useEditorTabTitles } from "@/components/content/useEditorTabTitles";

// 图标表示当前状态：浅色显示太阳、深色显示月亮、跟随系统显示显示器。
const THEME_ICON: Record<ThemePreference, React.ReactNode> = {
  light: <Sun className="w-5 h-5" />,
  dark: <Moon className="w-5 h-5" />,
  auto: <Monitor className="w-5 h-5" />,
};

// 走 ContentPanel 的面板（activePanel 路由层）。ContentPanel 内部通过 tab 机制
// 显示章节/skill/goink.md/diff/大纲，不经过 activePanel 路由。
const CONTENT_PANEL_IDS = new Set<PanelId>(["chapters", "skills"]);

interface Props {
  initialNovelId: number;
  initialShowHelp?: boolean;
}

export default function WorkspaceView({
  initialNovelId,
  initialShowHelp,
}: Props) {
  useCreativeActivity();
  const { t } = useTranslation();
  const THEME_LABEL: Record<ThemePreference, string> = {
    light: t("workspace.themeLight"),
    dark: t("workspace.themeDark"),
    auto: t("workspace.themeAuto"),
  };
  const contentRef = useRef<ContentPanelHandle>(null);
  const initialNovelReported = useRef(false);
  const automaticNovelSwitchPending = useRef(false);

  // novels 走 useNovels query（3.1）：替换原 novels state + loadNovels + useEffect。
  // 30s staleTime 内切面板不重复 fetch；novelsLoading 守卫「自动选小说」effect（替代 loadedRef）。
  const {
    data: novels = [],
    isLoading: novelsLoading,
    isSuccess: novelsLoaded,
  } = useNovels();
  const queryClient = useQueryClient();
  useAIFileCacheInvalidation();
  // 小说领域 UI 状态：activeNovelId 留 WorkspaceView（路由用）；
  // 对话框开关 + setter 由 NovelDialogs 订阅（3.6）；唯独 setExportNovelId 留此
  // —— SidePanel 通过 onExportNovel 触发开 dialog，setter 引用稳定不引发重渲染。
  const activeNovelId = useNovelStore((s) => s.activeNovelId);
  useEditorTabTitles(activeNovelId);
  // 顶栏面包屑第二级：当前激活标签的标题；没有打开文件时为 null，只显示书名。
  const activeTabTitle = useEditorTabsStore((s) => {
    const entry = s.byNovel[String(activeNovelId)];
    if (!entry) return null;
    return entry.tabs.find((tab) => tab.id === entry.activeTabId)?.title ?? null;
  });
  const setActiveNovelId = useNovelStore((s) => s.setActiveNovelId);
  const setExportNovelId = useNovelStore((s) => s.setExportNovelId);
  // 3.7: switchNovel action（set activeNovelId + SetActiveNovel 后端）。
  // switchToNovel 改瘦 wrapper 调它；closeAllTabs 删（useEditorTabs 接管 tab 切换）。
  const switchNovel = useNovelStore((s) => s.switchNovel);
  // 3.3: 创建小说 mutation。onSuccess 失效 novelKeys.all；
  // handleCreateNovel（SidePanel 内联表单）专用，dialog 路径的 createNovel 实例在 NovelDialogs。
  const createNovel = useCreateNovel();
  // 5.9: 保存封面 mutation。onSuccess invalidate novelKeys.all 让 useNovels refetch 拿新封面。
  const saveCover = useSaveCover();
  // activePanel/sidebarPanel/sidebarClosed 外置到 usePanelStore（2.7）。
  // 用 selector 订阅（而非整体解构）：actions 引用稳定不触发 re-render；
  // activePanel 等值变化才 re-render，避免同值 set 引发的循环。
  const activePanel = usePanelStore((s) => s.activePanel);
  const sidebarPanel = usePanelStore((s) => s.sidebarPanel);
  const sidebarClosed = usePanelStore((s) => s.sidebarClosed);
  const setActivePanel = usePanelStore((s) => s.setActivePanel);
  const setSidebarPanel = usePanelStore((s) => s.setSidebarPanel);
  const setSidebarClosed = usePanelStore((s) => s.setSidebarClosed);
  // focusMap 外置到 useFocusStore（2.8）。各 View 自己订阅 focusId。
  // styleSampleFocusId 语义不同（null=已处理），保留本地 state。
  const focusEntity = useFocusStore((s) => s.focusEntity);
  const [styleSampleFocusId, setStyleSampleFocusId] = useState<number | null>(
    null,
  );
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(!!initialShowHelp);
  const [activeSkillName, setActiveSkillName] = useState<string | null>(null);
  // 3.8 后续：tabTarget/activeContent/isDirty → useEditorStore；
  // selectedGitFile → useGitStore。写方调 getState().setXxx，读方组件自己订阅。
  // reset 由下方 effect 监听 activeNovelId 变化自动调，等价原 switchToNovel wrapper 的 3 行 setState。
  const [platformOS, setPlatformOS] = useState("");
  const { theme, toggle: toggleTheme } = useThemeStore();
  const { isMaximised, setIsMaximised } = useWindowState();
  const {
    sidePanelWidth,
    chatPanelWidth,
    setSidePanelWidth,
    setChatPanelWidth,
  } = useLayoutState();
  // 首次 mount 同步初始化 activeNovelId + activePanel（store 默认 0/"novels"，用 initialNovelId 覆盖）。
  // useLayoutEffect 在 paint 前跑，避免首屏用默认值再切换的闪烁。
  // 注：原 useState(initialNovelId) 同步初值，改 store 后 store 默认 0，必须在这里同步覆盖。
  // 恢复 ID 现在只作为候选，后端确认成功前保持未选书状态。
  useLayoutEffect(() => {
    setActiveNovelId(0);
    setActivePanel("novels");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── 更新检查（定时调度与状态封装在 useUpdateCheck）────────────────────────────
  const { updateResult, showUpdate, setShowUpdate } = useUpdateCheck();
  const annualReport = useAnnualReportEntry(
    showHelp || showSettings || showUpdate,
  );

  // ── 书籍管理弹窗（state 见 useNovelStore，3.2 外置）──────────────────────────────

  // ── 窗口状态 ────────────────────────────────────────────

  useEffect(() => {
    GetPlatform().then((info) => {
      if (info.os) setPlatformOS(info.os as string);
    });
  }, []);

  // ── 首次进入自动弹帮助 ──────────────────────────────────

  useEffect(() => {
    if (initialShowHelp) setShowHelp(true);
  }, [initialShowHelp]);

  // 3.8 后续：删 switchToNovel wrapper。切 novel 的 reset 改由下方 effect 监听
  // activeNovelId 变化自动调 useEditorStore/useGitStore 的 reset()——响应式而非命令式。
  // 调用方（handleImportedNovel/handleSelectNovel/handleCreateNovel/NovelDialogs）直接调
  // switchNovel(id) + setActivePanel("chapters")，tab 切换仍由 useEditorTabs 的 novelId effect 接管。
  // 用 useLayoutEffect 而非 useEffect：reset 须在 paint 前执行，否则 StatusBar 切小说时
  // 会多显一帧旧字数（useEffect 在 paint 后才跑，store 旧值多停留一帧）。
  useLayoutEffect(() => {
    useEditorStore.getState().reset();
    useGitStore.getState().reset();
  }, [activeNovelId]);

  const handleImportedNovel = useCallback(
    async (res: imp.ImportResult) => {
      // 临时：invalidateQueries 触发 useNovels refetch；3.3 mutation 建好后由 onSuccess 接管。
      await queryClient.invalidateQueries({ queryKey: novelKeys.all });
      // 3.8 后续：删 switchToNovel wrapper，直接调 switchNovel + setActivePanel。
      // reset 由 effect 监听 activeNovelId 变化自动调。
      await switchNovel(res.novel_id);
      setActivePanel("chapters");
    },
    [queryClient, switchNovel, setActivePanel],
  );

  const importNovel = useImportNovel({ onImported: handleImportedNovel });

  // ── SidePanel → ContentPanel 桥接 ─────────────────────────

  const {
    handleSelectChapter,
    handleSelectGoink,
    handleSelectVolumeOutline,
    handleSelectSkill,
    handleEditSkill,
    handleNewSkill,
    handleSearchNavigateChapter,
  } = useContentNavigation({
    contentRef,
    setActivePanel,
    setActiveSkillName,
  });

  // ── Approval ────────────────────────────────────────────

  async function handleApprove(toolId: string, feedback: string) {
    try {
      await ApproveTool(toolId, true, feedback);
    } catch (err) {
      toastError(toErrorMessage(err, t("approval.approveFailed")));
      return;
    }
  }

  function handleFileEditFinished(toolId: string, path?: string) {
    if (path) {
      void contentRef.current?.handleDiffApprove(toolId, path);
    } else {
      void contentRef.current?.handleDiffReject(toolId);
    }
  }

  async function handleReject(toolId: string, feedback: string) {
    try {
      await ApproveTool(toolId, false, feedback);
    } catch (err) {
      toastError(toErrorMessage(err, t("approval.rejectFailed")));
      return;
    }
    await contentRef.current?.handleDiffReject(toolId);
  }

  function handleApprovalFileEdit(data: {
    path: string;
    title: string;
    diff: string;
    original: string;
    modified: string;
    changeType: string;
    reason: string;
    toolId: string;
  }) {
    contentRef.current?.openDiffTab(data);
  }

  // ── 自动选择小说 ────────────────────────────────────────

  useEffect(() => {
    if (novelsLoading || !novelsLoaded || automaticNovelSwitchPending.current)
      return;
    const restoring = !initialNovelReported.current;
    initialNovelReported.current = true;
    const currentID = useNovelStore.getState().activeNovelId;
    const candidateID = restoring ? initialNovelId : currentID;
    const exists = novels.find((n) => n.id === candidateID);
    if (restoring || !exists) {
      const first = exists ?? novels[0];
      const nextID = first?.id ?? 0;
      automaticNovelSwitchPending.current = true;
      // 5.9: 改用 switchNovel（已封装 setActiveNovelId + SetActiveNovel 后端），替代 app.SetActiveNovel。
      // effect 内不 await（void 标记故意不等待），避免 effect 变 async。
      void switchNovel(nextID)
        .then(() => {
          if (useNovelStore.getState().activeNovelId === nextID) {
            setActivePanel(nextID ? "chapters" : "novels");
          }
        })
        .catch((err: unknown) => {
          toastError(toErrorMessage(err));
        })
        .finally(() => {
          automaticNovelSwitchPending.current = false;
        });
    }
    // 3.9 fix: 只在 novels 变化时触发（不加 activeNovelId）。
    // 否则新建小说时 switchToNovel 设 activeNovelId=新小说，但 useNovels refetch 未完，
    // novels 旧列表不含新小说 → find 失败 → 误选 novels[0]（旧小说）。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novels, novelsLoading, novelsLoaded]);

  function handleActivitySelect(id: SidebarPanelId) {
    const currentPanel = sidebarPanel ?? activePanel;
    if (id === currentPanel && !sidebarClosed) {
      setSidebarClosed(true);
      return;
    }
    setSidebarClosed(false);
    if (id === "search") {
      setSidebarPanel("search");
    } else {
      setSidebarPanel(null);
      setActivePanel(id);
      contentRef.current?.clearHighlight();
    }
  }

  // 3.8 后续：selectedGitFile 迁 useGitStore，GitHistoryList 自己写 store，不再透传 onSelectGitFile。
  // 4b: 接 type 透传给 focusEntity（storyarc 全局搜索区分 arc/node 跳转，其他领域 undefined）。
  function handleSearchNavigateEntity(
    panelId: PanelId,
    entityId: number,
    type?: "arc" | "node",
  ) {
    focusEntity(panelId, entityId, type);
    setActivePanel(panelId);
  }

  async function handleSelectNovel(n: novel.Novel) {
    try {
      // 3.8 后续：删 switchToNovel wrapper，直接调 switchNovel + setActivePanel。
      await switchNovel(n.id);
      setActivePanel("chapters");
    } catch (err) {
      console.error(err);
      toastError(toErrorMessage(err));
    }
  }

  async function handleCreateNovel() {
    try {
      if (!title.trim()) return;
      // 3.3: 改用 mutation，invalidate 由 onSuccess 接管；switchNovel + 清表单留 handler。
      const n = await createNovel.mutateAsync({
        title: title.trim(),
        description: description.trim(),
      });
      setTitle("");
      setDescription("");
      setShowCreate(false);
      // 3.8 后续：删 switchToNovel wrapper，直接调 switchNovel + setActivePanel。
      await switchNovel(n.id);
      setActivePanel("chapters");
    } catch (err) {
      console.error(err);
      toastError(toErrorMessage(err));
    }
  }

  // 3.6: 4 个对话框 handler（create-dialog/update/delete/export）已移到 NovelDialogs。
  // handleCreateNovel（SidePanel 内联表单）留此——它不走 dialog，直接 mutateAsync + switchNovel。

  async function handleSaveCover(novelID: number, file: File) {
    const buf = await file.arrayBuffer();
    try {
      await saveCover.mutateAsync({
        novelId: novelID,
        cover: Array.from(new Uint8Array(buf)),
      });
    } catch (err) {
      toastError(toErrorMessage(err, t("novel.coverSaveFailed")));
    }
  }

  const activeNovel = novels.find((n) => n.id === activeNovelId);

  return (
    <>
      <div className="h-screen flex flex-col overflow-hidden">
        <header
          className="h-11 flex items-center bg-sidebar shrink-0 select-none cursor-default border-b border-border-subtle"
          style={{ "--wails-draggable": "drag" } as React.CSSProperties}
          onDoubleClick={() => {
            WindowToggleMaximise();
            setIsMaximised((prev) => !prev);
          }}
        >
          <Logo className="h-7 w-7 ml-3 shrink-0" />
          <div className="flex-1 min-w-0 flex items-center gap-1.5 pl-2.5 text-[13px]">
            <span className="truncate font-medium text-foreground">
              {activeNovel?.title ?? "Goink"}
            </span>
            {activeTabTitle && (
              <>
                <ChevronRight className="w-3 h-3 shrink-0 text-subtle-foreground" />
                <span className="truncate text-muted-foreground">
                  {activeTabTitle}
                </span>
              </>
            )}
          </div>
          <div
            className="flex items-center h-full gap-0.5 pr-1"
            style={{ "--wails-draggable": "no-drag" } as React.CSSProperties}
          >
            <GitHubLink />
            <button
              onClick={() => {
                setSidebarClosed(true);
                setActivePanel("profile");
              }}
              className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors cursor-pointer ml-1.5 ${
                activePanel === "profile"
                  ? "text-foreground bg-hover"
                  : "text-muted-foreground hover:text-foreground hover:bg-hover"
              }`}
              title={t("workspace.profile")}
            >
              <User className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowHelp(true)}
              className="w-8 h-8 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-hover transition-colors cursor-pointer"
              title={t("workspace.help")}
            >
              <HelpCircle className="w-5 h-5" />
            </button>
            <button
              onClick={toggleTheme}
              className="w-8 h-8 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-hover transition-colors cursor-pointer"
              title={THEME_LABEL[theme]}
            >
              {THEME_ICON[theme]}
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="w-8 h-8 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-hover transition-colors cursor-pointer"
              title={t("workspace.settings")}
            >
              <Settings className="w-5 h-5" />
            </button>
            <WindowControls
              platformOS={platformOS}
              isMaximised={isMaximised}
              setIsMaximised={setIsMaximised}
            />
          </div>
        </header>

        <div className="flex-1 flex min-h-0 overflow-hidden">
          <ActivityBar onSelect={handleActivitySelect} />

          {!sidebarClosed && activePanel !== "chapter-management" && (
            <SidePanel
              novels={novels}
              novelId={activeNovelId}
              onSelectNovel={handleSelectNovel}
              onSelectChapter={handleSelectChapter}
              onSelectGoink={handleSelectGoink}
              onSelectVolumeOutline={handleSelectVolumeOutline}
              onExportNovel={(id) => setExportNovelId(id)}
              showCreate={showCreate}
              setShowCreate={setShowCreate}
              title={title}
              setTitle={setTitle}
              description={description}
              setDescription={setDescription}
              onCreateNovel={handleCreateNovel}
              activeSkillName={activeSkillName}
              onSelectSkill={handleSelectSkill}
              onEditSkill={handleEditSkill}
              onNewSkill={handleNewSkill}
              onSearchNavigateEntity={handleSearchNavigateEntity}
              onSearchNavigateChapter={handleSearchNavigateChapter}
              onSelectStyleSample={(id) => setStyleSampleFocusId(id)}
              sidePanelWidth={sidePanelWidth}
              onSidePanelResize={setSidePanelWidth}
            />
          )}

          {activePanel === "chapter-management" ? (
            <ErrorBoundary>
              <ChapterManagementView
                key={activeNovelId}
                novelId={activeNovelId}
              />
            </ErrorBoundary>
          ) : activePanel === "novels" ? (
            <BookshelfView
              onSelectNovel={handleSelectNovel}
              onSaveCover={handleSaveCover}
              onImportNovel={() => importNovel.startImport()}
            />
          ) : (
            CONTENT_PANEL_IDS.has(activePanel) && (
              <ContentPanel ref={contentRef} />
            )
          )}

          {/* Always mounted: pattern extraction is a long-running task, unmounting would interrupt progress listeners */}
          <div
            className={
              activePanel === "style-samples"
                ? "flex-1 flex flex-col min-h-0"
                : "hidden"
            }
          >
            <ErrorBoundary>
              <ExtractWorkspaceView
                novelId={activeNovelId}
                focusSampleId={styleSampleFocusId}
                onFocusSampleHandled={() => setStyleSampleFocusId(null)}
              />
            </ErrorBoundary>
          </div>
          {activePanel === "characters" ? (
            <ErrorBoundary>
              <CharacterListView novelId={activeNovelId} />
            </ErrorBoundary>
          ) : activePanel === "locations" ? (
            <ErrorBoundary>
              <LocationListView novelId={activeNovelId} />
            </ErrorBoundary>
          ) : activePanel === "storyarcs" ? (
            <ErrorBoundary>
              <ArcListView novelId={activeNovelId} />
            </ErrorBoundary>
          ) : activePanel === "timeline" ? (
            <ErrorBoundary>
              <TimelineView novelId={activeNovelId} />
            </ErrorBoundary>
          ) : activePanel === "reader" ? (
            <ErrorBoundary>
              <ReaderView novelId={activeNovelId} />
            </ErrorBoundary>
          ) : activePanel === "preferences" ? (
            <ErrorBoundary>
              <PreferenceView novelId={activeNovelId} />
            </ErrorBoundary>
          ) : activePanel === "novel-settings" ? (
            <ErrorBoundary>
              <NovelSettingView novelId={activeNovelId} />
            </ErrorBoundary>
          ) : activePanel === "git" ? (
            <ErrorBoundary>
              <GitCommitView />
            </ErrorBoundary>
          ) : activePanel === "profile" ? (
            <ErrorBoundary>
              <ProfileView
                reportSeason={annualReport.season}
                onOpenAnnualReport={annualReport.openReport}
              />
            </ErrorBoundary>
          ) : null}

          <div
            style={{
              display:
                activePanel === "chapter-management" ||
                activePanel === "profile"
                  ? "none"
                  : "contents",
            }}
          >
            <ChatPanel
              novelId={activeNovelId}
              onApprove={handleApprove}
              onReject={handleReject}
              onApprovalFileEdit={handleApprovalFileEdit}
              onFileEditFinished={handleFileEditFinished}
              chatPanelWidth={chatPanelWidth}
              onChatPanelResize={setChatPanelWidth}
            />
          </div>
        </div>

        <StatusBar />

        <SettingsDialog
          open={showSettings}
          onClose={() => setShowSettings(false)}
          initialTab="general"
        />

        <HelpDialog open={showHelp} onClose={() => setShowHelp(false)} />

        <NovelDialogs />

        <ImportProgressDialog
          {...importNovel.dialogProps}
          selectedModel={importNovel.selectedModel}
          models={importNovel.models}
          onModelChange={importNovel.onModelChange}
          onStartLLM={importNovel.startLLMImport}
        />

        <UpdateDialog
          open={
            showUpdate && !annualReport.reportOpen && !annualReport.promptOpen
          }
          result={updateResult}
          onClose={() => setShowUpdate(false)}
        />
        <AnnualReportOverlays entry={annualReport} />
      </div>
    </>
  );
}
