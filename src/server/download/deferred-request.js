// 来源暂不可达时保留用户的显式点击并自动重试（seq 71/708/R7）：临时限流、登录态缺失、空响应
// 都只说明「现在取不到」，不得丢弃点击、也不得改从低优先来源下载；恢复后按同一请求面重新准入。
// 持久行在 download_deferred 保持连续，仅传递纯净卡片入参给 request；以单调递增 revision 守卫重试重挂。
const RETRY_DELAY_MS = 3000;

export function createDeferredRequests({ repo, schedule, request, isImportPending = () => false }) {
  const armed = new Set();
  const timers = new Map();
  let stopped = false;
  let active = 0;
  const keyOf = (card) => `${card.workId}#${card.pageKey ?? ''}`;

  function arm(card, delay = RETRY_DELAY_MS) {
    const key = keyOf(card);
    if (armed.has(key)) return;
    armed.add(key);
    const handle = schedule(async () => {
      if (stopped || !armed.has(key)) return;
      timers.delete(key);
      armed.delete(key);
      if (isImportPending()) return;
      const row = repo.getDeferred(card);
      if (!row) {
        return;
      }
      const snapRev = repo.getDeferredRevision(card);
      active += 1;
      try {
        const res = await request(row);
        if (res?.reason === 'retry_superseded' && repo.getDeferredRevision(row) === snapRev) {
          arm(row);
        }
      } catch (err) {
        if (err.status !== 400 && repo.getDeferredRevision(row) === snapRev) {
          arm(row);
        }
      } finally {
        active -= 1;
      }
    }, delay);
    if (handle != null) timers.set(key, handle);
  }

  return {
    busyCount: () => active,
    stop() {
      stopped = true;
      for (const handle of timers.values()) clearTimeout(handle);
      timers.clear();
      armed.clear();
    },
    release(card) {
      return repo.dropDeferred({ workId: card.workId, pageKey: card.pageKey ?? null });
    },
    hold(card) {
      repo.holdDeferred(card);
      if (!isImportPending()) arm(card);
      return { accepted: true, created: false, reason: 'source_deferred' };
    },
    resume() {
      stopped = false;
      for (const row of repo.listDeferred()) arm(row, 0);
    },
  };
}
