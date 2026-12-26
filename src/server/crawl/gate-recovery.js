import { setImmediate as yieldTurn } from 'node:timers/promises';

const RECOVERY_PAGE_SIZE = 32;

// 滞留 gate_pending 作品自动补配对与入流恢复（seq 637 / GM-325）。
// 仅面向未关闭轮次的 gate_pending 行，遵守 1038（无真实分辨率行不进入配对）与
// 646/683（无具名页身份的 P 作品不进入配对）；按画师分页拉取、优先当前勾选画师，
// 逐项让出事件循环不阻塞交互。
export function createGateRecovery({
  repository,
  processPair,
  publishing,
  isImportPending = () => false,
  isSelected = null,
  wasRecentlyPaired = () => false,
  verifyNewSiteWorks = null,
}) {
  // @state-holder crawl-gate-recovery — single-flight guard for cooperative gate_pending recovery sweep.
  let inFlight = null;

  async function sweep() {
    if (isImportPending() || typeof repository.listGatePendingGroups !== 'function') return;
    const groups = repository.listGatePendingGroups();
    if (!groups.length) return;
    const prioritized = (group) => (isSelected ? Boolean(isSelected(group.artistId)) : group.tier === 1);
    groups.sort((left, right) => Number(prioritized(right)) - Number(prioritized(left)));
    let processed = 0;
    let settled = false;
    for (const group of groups) {
      if (isImportPending()) break;
      const task = repository.getTask(group.taskId);
      if (!task) continue;
      const pendingNew = typeof verifyNewSiteWorks === 'function'
        ? (repository.listPendingNewSiteWorks?.(group.artistId) ?? []).filter((w) => w.release_state === 'gate_pending')
        : [];
      const incompleteNewSiteWorkIds = pendingNew.length > 0
        ? verifyNewSiteWorks({ artistId: group.artistId, works: pendingNew })
        : null;
      let afterId = 0;
      for (;;) {
        if (isImportPending()) break;
        const page = repository.listGatePendingRecoveryPage({
          roundId: group.roundId,
          artistId: group.artistId,
          afterId,
          limit: RECOVERY_PAGE_SIZE,
          incompleteNewSiteWorkIds,
        });
        for (const row of page.items) {
          if (isImportPending()) break;
          if (wasRecentlyPaired(row.source, row.workId)) continue;
          try {
            await processPair(task, {
              workId: row.workId,
              source: row.source,
              sourcePid: row.sourcePid,
              resolution: row.resolution,
              pageKey: row.pageKey,
            });
            settled = true;
          } catch {
            // 单项恢复失败不阻断同批其余滞留作品，留待后续继续自动重试。
          }
          processed += 1;
          if (processed % 16 === 0 && !isImportPending()) {
            publishing.settle();
            settled = false;
          }
          await yieldTurn();
        }
        afterId = page.lastId;
        if (!page.more) break;
        await yieldTurn();
      }
      if (settled && !isImportPending()) {
        publishing.settle();
        settled = false;
      }
      await yieldTurn();
    }
    if (settled && !isImportPending()) publishing.settle();
  }

  return function recoverGatePending() {
    if (inFlight) return inFlight;
    const run = sweep().finally(() => {
      if (inFlight === run) inFlight = null;
    });
    inFlight = run;
    return run;
  };
}
