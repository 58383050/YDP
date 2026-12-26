// 启动轮登记与恢复编排（B04 M1 seq 614/616/248/619/621/628/631；B05 M1 组合根功能边界拆分）。
// 复用未关闭轮次批次身份、进行中任务不重复创建；中断任务按已持久化进度回队；
// 重扫队列恢复且顺序不变；启动恢复把中断任务真实回队（抓取侧变更）→ 经既有单一
// crawl-changed 发一次提示，S04 任务页经同一 SSE 重取（§5.2 / §11 P9，无第二事件类）。
import { decideFetchMode } from './scope.js';
import { setImmediate as yieldTurn } from 'node:timers/promises';

export function createCrawlStartup({ rounds, identityRepo, scheduler, queue, publish, wake }) {
  let round;
  const enrolled = new Map();
  function enroll(artistId, added = false) {
    if (!round || !identityRepo.getFetchScope(artistId)) return false;
    const accounts = identityRepo.listAccounts(artistId).filter(row => row.status !== 'archived');
    const previous = enrolled.get(artistId);
    const first = accounts.filter(row => !row.first_full_done);
    if (previous && !first.some(row => !previous.has(row.id))) return false;
    if (added && !first.length) return false;
    round = rounds.admitStartupTask(round);
    const scope = decideFetchMode({ firstFullDone: accounts.length && !first.length });
    const firstOnly = added || (first.length > 0 && first.length < accounts.length);
    const { created } = scheduler.ensureTask({ roundId: round.id, artistId, scope, firstOnly });
    enrolled.set(artistId, new Set(accounts.map(row => row.id)));
    return created || Boolean(previous);
  }
  function registerRound(batchSize) {
    round = rounds.ensureStartupRound();
    const artists = identityRepo.listFetchScope()[Symbol.iterator]();
    function registerBatch() {
      for (let count = 0; count < batchSize; count++) {
        const next = artists.next();
        if (next.done) {
          publish({ kind: 'startup-recover' });
          return round;
        }
        enroll(next.value);
      }
      return yieldTurn().then(registerBatch);
    }
    return registerBatch();
  }
  return {
    // 614/616：启动轮登记——唯一开轮位，仅启动触发（组合根启动链调用）。
    register(ready) {
      scheduler.recover();
      queue.recover();
      return ready ? ready.then(() => registerRound(16)) : registerRound(Infinity);
    },
    enroll(artistId) {
      if (!enroll(artistId, true)) return;
      publish({ kind: 'task-enrolled', artistId });
      wake();
    },
  };
}
