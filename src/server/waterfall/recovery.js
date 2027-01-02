// seq 755/756 补回判据（§2.1 WF/REPO:recoveryOf；R7-10 唯一实现）。
// 问题＝「本次 full-rescan/mixed 轮发布的作品，是否属于合格补回」；只消费抓取域公开投影，
// 与卡片本地文件选择无依赖：无任何本地文件时补回照常判定（独立事实边界）。
// 设 R＝该作品本次取得 released/partial_released 的 full-rescan/mixed 轮；E＝同画师、
// 有 crawl_task 登记、开始时刻早于 R 开始时刻的全部更早轮次集合。
// true 的充要条件三条同时成立：①E 中至少一轮该作品确有被尝试（crawl_work 行）且无成功回执；
// ②该 (source, work_id) 在 E 集合及更早任何轮无 released/partial_released 行；
// ③R 内该行通过硬准入（发布终态即上游 B02/admission 判定结果，本函数不重判）。

import { sourcePidOf } from './display-source.js';

export function createRecovery({ released, crawlRepo }) {
  function recoveryOf(workId) {
    // 问题：原先无参 released.listReleased().find(...) 全库扫 17 万+行只为查 1 件作品；改为索引单行查询 releasedOf。
    const row = typeof released.releasedOf === 'function'
      ? released.releasedOf(workId)
      : released.listReleased().find((entry) => entry.workId === workId);
    if (!row) return false;
    // 轮次事实只取抓取域公开投影（roundFacts），不读对方存储列名。
    const releasedRound = crawlRepo.roundFacts(row.roundId);
    if (!releasedRound || !['full-rescan', 'mixed'].includes(releasedRound.kind)) return false;
    const earlier = crawlRepo.recoveryRoundsForArtist(row.artistId, { beforeStartedAt: releasedRound.startedAt });
    if (earlier.length === 0) return false;
    const attempted = earlier.some((r) =>
      crawlRepo.workAttemptedInRound({ roundId: r.id, workId, source: row.source }));
    if (!attempted) return false;
    const earlierReleased = earlier.some((r) =>
      crawlRepo.workReleasedInRound({ roundId: r.id, workId, source: row.source }));
    if (earlierReleased) return false;
    const sourcePid = sourcePidOf(released.sourcesOf(workId), row.source);
    if (sourcePid == null) return false;
    return !crawlRepo.hasSuccessfulPairReceiptInRounds({
      source: row.source,
      sourcePid,
      roundIds: earlier.map((round) => round.id),
    });
  }

  return { recoveryOf };
}
