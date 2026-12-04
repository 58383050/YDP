// 门槛与统一入流（seq 620/623/636/637/638/639 主落点 G、1067 汇总跟随；方案 §8.4）。
// seq 636 唯一权威实现点（方案 §3.2-2）：B02 的 90/594 与本批 1067 只引用本文件判定，
// 不建第二套门槛。准入判定本体在 platform/works/admission.js（唯一权威，只消费其结果）。
//
// 入流链（636）：扫描/检索期间只存候选（candidate）→ 本轮扫描完毕 markScanComplete
// （candidate 全体统一入待发布集合 gate_pending，轮次进入 settling）→ 相似度回执满足必要
// 检索要求后 applySimilarity 于同一发布时点翻转 released/partial_released。
// 未过门槛（相似度失败）的行停留在 gate_pending 继续自动重试（637），不入流、不人工排除（635）。
export function createGates({ repository, clock }) {
  return {
    // 636(2)：扫描/检索期间仅保存候选——不提前成卡。同轮同源同作品唯一（repository 去重）。
    submitCandidate({ roundId, source, workId, artistId }) {
      return repository.recordWork({ roundId, source, workId, artistId, releaseState: 'candidate', now: clock() });
    },

    // 636：本轮扫描完毕（该轮无进行中任务，engine 判定后调用）→ 全部候选统一进入待发布集合，
    // 同一发布时点入流的前提就绪。轮次进入 settling（§8.1 状态机）。
    markScanComplete(roundId) {
      for (const work of repository.listWorksByState(roundId, ['candidate'])) {
        repository.setWorkReleaseState(work.id, 'gate_pending');
      }
      repository.setRoundStatus(roundId, 'settling');
    },

    // 636/637 唯一入流判定：按逐对相似度回执（repository.listLatestPairReceipts，跨轮取最新——
    // 与 engine 复用判定同口径：他轮重试成功也兑现本轮待发布残留，GM-325）
    // 翻转发布集合。前置（637）：本轮历史重扫（如有）必须已完成＝轮次已 settling——
    // 未扫完任何行都不入流。失败项不入流、继续自动重试；部分发布不算整轮检索完成
    // （仍有待发布残留时，本批 released 行如实落 partial_released）。
    applySimilarity(roundId) {
      const round = repository.getRound(roundId);
      if (!round || round.status !== 'settling') return { released: [], pending: repository.countPendingWorks(roundId) };
      const released = [];
      for (const receipt of repository.listLatestPairReceipts()) {
        const work = repository
          .listWorksByState(roundId, ['gate_pending'])
          .find((w) => w.source === receipt.source && w.work_id === receipt.workId);
        if (!work || !receipt.similarityOk) continue; // 未过门槛不入流（620/636）
        repository.setWorkReleaseState(work.id, 'released');
        released.push(work.id);
      }
      const pending = repository.countPendingWorks(roundId);
      if (released.length > 0 && pending > 0) {
        // 637：少数相似度失败 → 已成功部分作为同一成功部分先行发布（部分发布例外）。
        for (const id of released) repository.setWorkReleaseState(id, 'partial_released');
      }
      return { released, pending };
    },

    // 636 读取面：已入流集合 / 待发布集合（消费方：本批测试与后续读取路由；B05 瀑布流消费 released）。
    releaseSet(roundId) {
      return repository.listWorksByState(roundId, ['released', 'partial_released']);
    },
    pendingSet(roundId) {
      return repository.listWorksByState(roundId, ['candidate', 'gate_pending']);
    },

    // 623/638/639 归并分派唯一实现（方案 §8.1：分派判定只经 G 一处，R 只持轮次行）：
    // - 手动历史重扫运行中（该画师在 full-rescan/mixed 轮有进行中任务）→ 并入该重扫轮（639）；
    // - 否则该画师在增量轮有进行中任务 → 并入该轮候选（623 前半）；
    // - 否则（旧轮仅剩失败残留、无进行中任务）→ 独立新轮（638），不等待旧轮恢复。
    // 生产调用方＝B02 链的组合根注入回调接缝（§14.1，随 M3 落地）；分派判定本身本批交付。
    routeDiscovery({ artistId }) {
      const rescanRound = repository.findActiveRoundForArtist(artistId, ['full-rescan', 'mixed']);
      if (rescanRound) return { roundId: rescanRound.id, reason: 'merge_into_rescan' };
      const currentRound = repository.findActiveRoundForArtist(artistId, ['incremental']);
      if (currentRound) return { roundId: currentRound.id, reason: 'merge_current' };
      return { roundId: null, reason: 'independent_new_round' };
    },
  };
}
