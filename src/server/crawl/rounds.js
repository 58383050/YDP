// 轮次与批次身份（seq 614/616/248/638/639 主落点 R；方案 §8.1）。
// 只持轮次行的生命周期：开轮位、批次身份延续、关闭判定。轮次归并分派（623/638/639 的判定）
// 在 crawl/gates.js（单一实现），本文件不做分派；任务状态机在 crawl/scheduler.js。
//
// 唯一开轮位＝组合根启动链（main.js 启动钩子调 ensureStartupRound；seq 614/1100：仅启动触发，
// 无 06:00 定时、无手动新轮入口——本文件没有任何定时器注册，调用方枚举只有启动链）。
import { randomUUID } from 'node:crypto';

export function createRounds({ repository, clock }) {
  return {
    // 614/616/248：启动轮登记。已存在未关闭的增量轮 → 复用其 batch_id 续跑（248 批次身份
    // 跨重启延续，不新建）；否则新建 incremental 轮。已 closed 的批次不混入当前。
    // 638 的新一轮划分不在启动链：旧轮残留由后续轮次独立发布承载（分派判定在 gates.routeDiscovery），
    // 启动登记只遵守 248 的批次身份延续。
    ensureStartupRound() {
      const existing = repository.findResumableIncrementalRound();
      if (existing) return existing;
      return repository.createRound({ batchId: randomUUID(), kind: 'incremental', startedAt: clock() });
    },

    // 手动历史全量重扫轮（engine 执行重扫队列项时开；626：等增量完成后再执行）。
    openRescanRound() {
      return repository.createRound({ batchId: randomUUID(), kind: 'full-rescan', startedAt: clock() });
    },

    // 638/GM-144：轮能否关闭只有一个判定——「该轮已无未定任务」（roundHasUnsettledTasks：
    // queued/running/yielding/failed_retryable 皆无）且待发布/候选残留清空，才 closed。
    // 含 failed_retryable 的轮不得关闭（不谎报整轮完成）；发布集合清空不等于任务全终态。
    // 返回是否实际关闭。
    closeIfIdle(roundId) {
      if (repository.roundHasUnsettledTasks(roundId)) return false;
      if (repository.countPendingWorks(roundId) > 0) return false;
      const round = repository.getRound(roundId);
      if (!round || round.status === 'closed') return false;
      repository.setRoundStatus(roundId, 'closed', { endedAt: clock() });
      return true;
    },
  };
}
