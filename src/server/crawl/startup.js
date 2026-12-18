// 启动轮登记与恢复编排（B04 M1 seq 614/616/248/619/621/628/631；B05 M1 组合根功能边界拆分）。
// 复用未关闭轮次批次身份、进行中任务不重复创建；中断任务按已持久化进度回队；
// 重扫队列恢复且顺序不变；启动恢复把中断任务真实回队（抓取侧变更）→ 经既有单一
// crawl-changed 发一次提示，S04 任务页经同一 SSE 重取（§5.2 / §11 P9，无第二事件类）。
import { decideFetchMode } from './scope.js';

export function createCrawlStartup({ rounds, identityRepo, scheduler, queue, publish, wake }) {
  let round;
  const enrolled = new Set();
  function enroll(artistId) {
    if (!round || enrolled.has(artistId) || !identityRepo.getFetchScope(artistId)) return false;
    const [account] = identityRepo.listAccounts(artistId);
    round = rounds.admitStartupTask(round);
    const { created } = scheduler.ensureTask({
      roundId: round.id, artistId, scope: decideFetchMode({ firstFullDone: account?.first_full_done }),
    });
    enrolled.add(artistId);
    return created;
  }
  function registerRound() {
    round = rounds.ensureStartupRound();
    for (const artistId of identityRepo.listFetchScope()) enroll(artistId);
    publish({ kind: 'startup-recover' });
    return round;
  }
  return {
    // 614/616：启动轮登记——唯一开轮位，仅启动触发（组合根启动链调用）。
    register(ready) {
      scheduler.recover();
      queue.recover();
      return ready ? ready.then(registerRound) : registerRound();
    },
    enroll(artistId) {
      if (!enroll(artistId)) return;
      publish({ kind: 'task-enrolled', artistId });
      wake();
    },
  };
}
