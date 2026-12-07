import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  DeleteChapter,
  ForceDeleteChapter,
  PlaceChapter,
} from "@/lib/wailsjs/go/app/App";
import type { chapter } from "@/lib/wailsjs/go/models";
import {
  arcNodeKeys,
  chapterKeys,
  characterKeys,
  maxChapterKeys,
  readerKeys,
  storyarcKeys,
  timelineKeys,
} from "@/lib/queryKeys";

export function useChapterStructureMutations(novelId: number) {
  const qc = useQueryClient();
  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: chapterKeys.list(novelId) }),
      qc.invalidateQueries({ queryKey: maxChapterKeys.detail(novelId) }),
    ]);
  };
  const refreshReferences = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: timelineKeys.list(novelId) }),
      qc.invalidateQueries({ queryKey: storyarcKeys.list(novelId) }),
      qc.invalidateQueries({ queryKey: arcNodeKeys.list(novelId) }),
      qc.invalidateQueries({ queryKey: readerKeys.list(novelId) }),
      qc.invalidateQueries({ queryKey: characterKeys.relations(novelId) }),
    ]);
  };

  const place = useMutation({
    mutationFn: (input: chapter.PlaceInput) => PlaceChapter(input),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: number) => DeleteChapter(novelId, id),
    onSuccess: async (result) => {
      if (result.deleted) await refresh();
    },
  });
  const forceRemove = useMutation({
    mutationFn: (id: number) => ForceDeleteChapter(novelId, id),
    onSuccess: async (result) => {
      if (result.deleted) {
        await Promise.all([refresh(), refreshReferences()]);
      }
    },
  });

  return { place, remove, forceRemove };
}
