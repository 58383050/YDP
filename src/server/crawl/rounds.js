// 轮次与批次身份（seq 614/616/248/638/639 主落点 R、207/248 快照增量；方案 §8.1）。
// 持轮次行的生命周期：开轮位、批次身份延续、关闭判定（含 M2 增量：轮次可信终止时先结算
// 后快照）。轮次归并分派（623/638/639 的判定）在 crawl/gates.js（单一实现），本文件不做
// 分派；任务状态机在 crawl/scheduler.js。
//
// 唯一开轮位＝组合根启动链（main.js 启动钩子调 crawl/startup.js#register，register 调
// ensureStartupRound，即 main → startup → rounds；seq 614/1100：仅启动触发，
// 无 06:00 定时、无手动新轮入口——本文件没有任何定时器注册，调用方枚举只有启动链）。
import { randomUUID } from 'node:crypto';
import { createSettlement } from './settlement.js';
import { createCounters } from './counters.js';

export function createRounds({ repository, clock, listVersions, onRoundClosed = null }) {
  // M2 增量（207/248/259）：结算与统计口径经域内唯一实现点组装——settlement（259 结算）
  // 与 counters（§8.5 口径）；页事实测量面 listVersions 由组合根必填注入（main.js 装配
  // platform/works/versions.js 的唯一查询实现；测试夹具同源注入，无未接线回退分支）。
  const settlement = createSettlement({ repository, listVersions });
  const counters = createCounters({ repository, settlement });
  const openIncremental = () => repository.createRound({
    batchId: randomUUID(), kind: 'incremental', startedAt: clock(),
  });
  return {
    // 614/616/248：启动轮登记。已存在未关闭的增量轮 → 复用其 batch_id 续跑（248 批次身份
    // 跨重启延续，不新建）；否则新建 incremental 轮。已 closed 的批次不混入当前。
    // 638 的新一轮划分不在启动链：旧轮残留由后续轮次独立发布承载（分派判定在 gates.routeDiscovery），
    // 启动登记只遵守 248 的批次身份延续。
    ensureStartupRound() {
      const existing = repository.findResumableIncrementalRound();
      if (existing) return existing;
      return openIncremental();
    },

    admitStartupTask(round) {
      const { status } = repository.getRound(round.id);
      if (status === 'open' || status === 'running') return round;
      return openIncremental();
    },

    // 手动历史全量重扫轮（engine 执行重扫队列项时开；626：等增量完成后再执行）。
    openRescanRound() {
      return repository.createRound({ batchId: randomUUID(), kind: 'full-rescan', startedAt: clock() });
    },

    // 638/GM-144：轮能否关闭只有一个判定——「该轮已无未定任务」（roundHasUnsettledTasks：
    // queued/running/yielding/failed_retryable 皆无）且待发布/候选残留清空，才 closed。
    // 含 failed_retryable 的轮不得关闭（不谎报整轮完成）；发布集合清空不等于任务全终态。
    // 返回是否实际关闭。
    // M2 增量（关闭＝「本轮处理结束」唯一时刻，205/210/259）：关闭前先按实际已收录页结算
    // （259：可信终止事实＝轮已无未定任务，唯一结算位），再写轮次历史快照（207：每轮独立
    // 一份、只追加不改写；248：批次身份去重累计的口径在 counters.batchMetrics）。
    closeIfIdle(roundId) {
      if (repository.roundHasUnsettledTasks(roundId)) return false;
      if (repository.countPendingWorks(roundId) > 0) return false;
      const round = repository.getRound(roundId);
      if (!round || round.status === 'closed') return false;
      const now = clock();
      settlement.settleRound(roundId);
      repository.appendRoundStat({ roundId, snapshot: counters.roundSnapshot(roundId, { now }), now });
      repository.setRoundStatus(roundId, 'closed', { endedAt: now });
      // 结算驱动：关轮是相似轮的唯一可信终止时刻，交接线层续跑（不在此实现推进）。
      if (onRoundClosed) onRoundClosed(roundId);
      return true;
    },
  };
}
