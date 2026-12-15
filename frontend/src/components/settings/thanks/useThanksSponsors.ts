import { useCallback, useEffect, useMemo, useState } from "react";
import { GetThanksSponsors } from "@/lib/wailsjs/go/app/App";
import type { thanks } from "@/lib/wailsjs/go/models";

// 最新一位且 14 天内才标 NEW，避免名单长期不变时一直挂着标签。
const FRESH_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

function isFreshDate(date: string): boolean {
  const time = Date.parse(`${date}T00:00:00`);
  return Number.isFinite(time) && Date.now() - time <= FRESH_WINDOW_MS;
}

// useThanksSponsors 负责加载、刷新与降级状态，并把名单整理成展示顺序。
// 组件只消费结果，不关心缓存与 err_code。
export function useThanksSponsors() {
  const [sponsors, setSponsors] = useState<thanks.Sponsor[]>([]);
  const [source, setSource] = useState("");
  const [warningCode, setWarningCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [newestFresh, setNewestFresh] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async (force: boolean) => {
    try {
      const result = await GetThanksSponsors(force);
      setSponsors(result.sponsors);
      setSource(result.source);
      setWarningCode(result.warningCode ?? "");
      // 新鲜度在加载回调里判断，避免在 render 期间读取当前时间。
      const newestDate = result.sponsors.reduce(
        (max, sponsor) => (sponsor.date > max ? sponsor.date : max),
        "",
      );
      setNewestFresh(newestDate !== "" && isFreshDate(newestDate));
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
      setReloadKey((key) => key + 1);
    }
  }, []);

  // 刷新由用户操作触发，同步打开 loading；首屏 effect 复用初始 loading 状态，
  // 避免在 effect 里同步 setState 触发级联渲染。
  const refresh = useCallback(() => {
    setLoading(true);
    void load(true);
  }, [load]);

  useEffect(() => {
    void load(false);
  }, [load]);

  // JSON 中按赞赏时间升序存放，这里倒序展示（最新在前）。
  // sort 是稳定排序，同一天的条目保持文件里的原始顺序。
  const ordered = useMemo(
    () => [...sponsors].sort((a, b) => b.date.localeCompare(a.date)),
    [sponsors],
  );

  return {
    sponsors: ordered,
    source,
    warningCode,
    loading,
    failed,
    newestFresh,
    reloadKey,
    refresh,
  };
}
