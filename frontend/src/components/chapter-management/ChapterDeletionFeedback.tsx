import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { chapter, deletion } from "@/lib/wailsjs/go/models";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useEditorTabsStore } from "@/components/content/useEditorTabsStore";

export type BlockedChapterDeletion = {
  item: chapter.Chapter;
  references: deletion.Blocker[];
};

interface Props {
  novelId: number;
  deleteTarget: chapter.Chapter | null;
  blocked: BlockedChapterDeletion | null;
  loading: boolean;
  forceLoading: boolean;
  onConfirm: () => void | Promise<void>;
  onForceDelete: () => void | Promise<void>;
  onClose: () => void;
  onDismissBlocked: () => void;
}

function hasUnsavedEdits(novelId: number, item: chapter.Chapter | null) {
  return (
    item !== null &&
    (useEditorTabsStore.getState().byNovel[String(novelId)]?.tabs ?? []).some(
      (tab) =>
        (tab.path === item.file_path || tab.path === item.outline_file_path) &&
        (tab.isDirty || tab.outlineIsDirty),
    )
  );
}

export default function ChapterDeletionFeedback({
  novelId,
  deleteTarget,
  blocked,
  loading,
  forceLoading,
  onConfirm,
  onForceDelete,
  onClose,
  onDismissBlocked,
}: Props) {
  const { t } = useTranslation();
  const [forceConfirmOpen, setForceConfirmOpen] = useState(false);
  const deleteHasUnsaved = hasUnsavedEdits(novelId, deleteTarget);
  const forceHasUnsaved = hasUnsavedEdits(novelId, blocked?.item ?? null);

  const forceCounts = new Map<string, number>();
  for (const reference of blocked?.references ?? []) {
    forceCounts.set(reference.kind, (forceCounts.get(reference.kind) ?? 0) + 1);
  }
  const forceMessage =
    blocked === null
      ? ""
      : [
          t("chapterManagement.forceDeleteIntro"),
          ...[...forceCounts.entries()].map(
            ([kind, count]) =>
              `· ${t(`chapterManagement.blockerKind.${kind}`, {
                defaultValue: kind,
              })} × ${count}: ${t(`chapterManagement.blockerAction.${kind}`, {
                defaultValue: "",
              })}`,
          ),
          ...(forceHasUnsaved
            ? [t("chapterManagement.forceDeleteUnsaved")]
            : []),
        ].join("\n");

  return (
    <>
      {blocked && (
        <section
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-sm font-medium text-destructive">
              {t("chapterManagement.deleteBlocked", {
                title: blocked.item.title,
              })}
            </h2>
            <button
              type="button"
              onClick={() => {
                setForceConfirmOpen(false);
                onDismissBlocked();
              }}
              className="text-sm underline"
            >
              {t("common.close")}
            </button>
          </div>
          <ul className="mt-2 list-inside list-disc text-sm">
            {blocked.references.map((reference) => (
              <li key={`${reference.kind}:${reference.id}`}>
                {t(`chapterManagement.blockerKind.${reference.kind}`, {
                  defaultValue: reference.kind,
                })}{" "}
                · {reference.label} (ID {reference.id})
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => setForceConfirmOpen(true)}
              className="h-8 rounded-md bg-destructive px-3 text-sm text-destructive-foreground transition-colors hover:bg-destructive/85"
            >
              {t("chapterManagement.forceDelete")}
            </button>
          </div>
        </section>
      )}
      <ConfirmDialog
        open={deleteTarget !== null}
        title={t("chapterManagement.deleteChapter")}
        message={t(
          deleteHasUnsaved
            ? "chapterManagement.deleteChapterConfirmUnsaved"
            : "chapterManagement.deleteChapterConfirm",
          { title: deleteTarget?.title ?? "" },
        )}
        danger
        loading={loading}
        onConfirm={onConfirm}
        onClose={onClose}
      />
      <ConfirmDialog
        open={forceConfirmOpen && blocked !== null}
        title={t("chapterManagement.forceDeleteTitle", {
          title: blocked?.item.title ?? "",
        })}
        message={forceMessage}
        confirmText={t("chapterManagement.forceDeleteConfirmAction")}
        danger
        loading={forceLoading}
        onConfirm={async () => {
          await onForceDelete();
          setForceConfirmOpen(false);
        }}
        onClose={() => {
          if (!forceLoading) setForceConfirmOpen(false);
        }}
      />
    </>
  );
}
