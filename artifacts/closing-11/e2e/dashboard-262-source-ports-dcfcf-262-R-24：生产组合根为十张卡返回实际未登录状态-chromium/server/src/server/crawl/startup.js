// 启动轮登记与恢复编排（B04 M1 seq 614/616/248/619/621/628/631；B05 M1 组合根功能边界拆分）。
// 复用未关闭轮次批次身份、进行中任务不重复创建；中断任务按已持久化进度回队；
// 重扫队列恢复且顺序不变；启动恢复把中断任务真实回队（抓取侧变更）→ 经既有单一
// crawl-changed 发一次提示，S04 任务页经同一 SSE 重取（§5.2 / §11 P9，无第二事件类）。
import { decideFetchMode } from './scope.js';

export function createCrawlStartup({ db, rounds, identityRepo, scheduler, queue, publish }) {
  return {
    // 614/616：启动轮登记——唯一开轮位，仅启动触发（组合根启动链调用）。
    register() {
      const round = rounds.ensureStartupRound();
      for (const row of db.prepare('SELECT artist_id FROM artist_fetch_scope').all()) {
        const accounts = identityRepo
          .listAccounts(row.artist_id)
          .map((a) => ({ platform: a.platform, accountUid: a.account_uid, firstFullDone: a.first_full_done }));
        scheduler.ensureTask({ roundId: round.id, artistId: row.artist_id, scope: decideFetchMode(accounts[0]) });
      }
      scheduler.recover();
      queue.recover();
      publish({ kind: 'startup-recover' });
      return round;
    },
  };
}
