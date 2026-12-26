// 门槛与统一入流（seq 620/623/636/637/638/639 主落点 G、1067 汇总跟随；方案 §8.4）。
// seq 636 唯一权威实现点（方案 §3.2-2）：B02 的 90/594 与本批 1067 只引用本文件判定，
// 不建第二套门槛。准入判定本体在 platform/works/admission.js（唯一权威，只消费其结果）。
//
// 入流链（636/CLOSING-27）：扫描/检索期间只存候选（candidate）→ 该画师扫描完毕
// markScanComplete({artistId}) 逐画师入待发布集合 gate_pending；整轮空闲时再全体入待发布并置
// settling → 相似度回执满足必要检索要求后 applySimilarity 翻转 released/partial_released。
// 未过门槛（相似度失败）的行停留在 gate_pending 继续自动重试（637），不入流、不人工排除（635）。
// 136：已成功配对的既有作品本轮只记 checked（真实检查事实），不进候选/待发布/发布集合。
export function createGates({ repository, clock, onArtistProgress, onNewSiteReleased, verifyNewSiteWorks = null }) {
  return {
    // 636(2)：扫描/检索期间仅保存候选——不提前成卡。同轮同源同作品唯一（repository 去重）。
    submitCandidate({ roundId, source, workId, artistId, initialSite = false }) {
      return repository.recordWork({ roundId, source, workId, artistId, releaseState: 'candidate', now: clock(), initialSite });
    },

    // 136：本轮真实检查过的既有作品（已成功配对）——保留检查事实，不产生发布候选。
    recordChecked({ roundId, source, workId, artistId }) {
      return repository.recordWork({ roundId, source, workId, artistId, releaseState: 'checked', now: clock() });
    },

    // 636/CLOSING-27：该画师扫描完毕即入待发布集合（GM-138 不阻塞其他画师）；
    // 整轮空闲时再全体入待发布并置 settling（§8.1 状态机）。
    markScanComplete(roundId, { artistId, sources } = {}) {
      const apply = () => {
        for (const work of repository.listWorksByState(roundId, ['candidate'], artistId, sources)) {
          repository.setWorkReleaseState(work.id, 'gate_pending');
        }
        if (artistId === undefined && sources === undefined) repository.setRoundStatus(roundId, 'settling');
      };
      if (typeof repository.transaction === 'function') repository.transaction(apply);
      else apply();
    },

    // 636/637 唯一入流判定：按逐对相似度回执（repository.listLatestPairReceipts，跨轮取最新——
    // 与 engine 复用判定同口径：他轮重试成功也兑现本轮待发布残留，GM-325）
    // 翻转发布集合。前置（637/CLOSING-27）：只有已 markScanComplete 的画师候选才在
    // gate_pending；未扫完的画师作品仍是 candidate，任何回执都不入流。失败项不入流、
    // 继续自动重试；同一画师仍有失败残留时，本批 released 行如实落 partial_released。
    applySimilarity(roundId, settleContext = null, { artistIds = null } = {}) {
      // 同轮按来源和作品唯一。成功后移出本次集合，后续回执不会重复发布。
      const keyOf = (source, workId) => `${source}:${workId}`;
      const pendingRows = artistIds
        ? [...new Set(artistIds)].flatMap((artistId) => repository.listWorksByState(roundId, ['gate_pending'], artistId))
        : repository.listWorksByState(roundId, ['gate_pending']);
      const pending = new Map(pendingRows.map(work => [keyOf(work.source, work.work_id), work]));
      if (pending.size === 0) {
        return { released: [], pending: repository.countPendingWorks(roundId) };
      }
      const released = [];
      const receipts = settleContext?.receipts ?? repository.listLatestPairReceipts();
      let okOrder = settleContext?.okOrder;
      if (!okOrder) {
        okOrder = new Map();
        for (let i = 0; i < receipts.length; i += 1) {
          const r = receipts[i];
          if (!r.similarityOk) continue;
          const k = keyOf(r.source, r.workId);
          if (!okOrder.has(k)) okOrder.set(k, i);
        }
      }
      const okKeys = okOrder;
      if (settleContext && !settleContext.receipts) {
        settleContext.receipts = receipts;
        settleContext.okOrder = okOrder;
        settleContext.okKeys = okKeys;
      }
      // #83/#84/#85 硬约束：新站点(initial_site=1)必须等该画师该站点完全抓完(无429/未完页/first_full_done=0/candidate)
      // 且全部新站作品均通过与该画师已有全部图的相似度检索后，才统一原子释放/计入新站图。
      // 仅针对本轮实际存在 similarityOk 待释放新站作品的 (artistId, source) 分组做门控核验，避免无关画师跨轮重复全扫。
      const blockedNewSite = new Set();
      const releasableNewGroups = new Set();
      const releasableArtists = new Set();
      for (const work of pending.values()) {
        if (work.initial_site !== 1) continue;
        if (!okKeys.has(keyOf(work.source, work.work_id))) continue;
        releasableNewGroups.add(`${work.artist_id}:${work.source}`);
        releasableArtists.add(work.artist_id);
      }
      if (releasableNewGroups.size > 0) {
        const incompleteSources = settleContext?.incompleteNewSiteSources
          ?? new Set((repository.listIncompleteNewSiteSources?.() ?? []).map((row) => `${row.artist_id}:${row.source}`));
        if (settleContext && !settleContext.incompleteNewSiteSources) {
          settleContext.incompleteNewSiteSources = incompleteSources;
        }
        for (const groupKey of releasableNewGroups) {
          if (incompleteSources.has(groupKey)) blockedNewSite.add(groupKey);
        }
        const byArtistSource = new Map();
        const hasPendingRepo = typeof repository.listPendingNewSiteWorks === 'function';
        for (const artistId of releasableArtists) {
          let artistHasUnblockedGroup = false;
          for (const groupKey of releasableNewGroups) {
            if (groupKey.startsWith(`${artistId}:`) && !blockedNewSite.has(groupKey)) {
              artistHasUnblockedGroup = true;
              break;
            }
          }
          if (!artistHasUnblockedGroup) continue;
          const artistPendingNew = hasPendingRepo
            ? repository.listPendingNewSiteWorks(artistId)
            : [...pending.values()].filter((w) => w.initial_site === 1 && w.artist_id === artistId);
          for (const row of artistPendingNew) {
            const groupKey = `${row.artist_id}:${row.source}`;
            if (!releasableNewGroups.has(groupKey) || blockedNewSite.has(groupKey)) continue;
            if (row.release_state !== 'gate_pending' || !okKeys.has(keyOf(row.source, row.work_id))) {
              blockedNewSite.add(groupKey);
              byArtistSource.delete(groupKey);
              continue;
            }
            if (!byArtistSource.has(groupKey)) byArtistSource.set(groupKey, []);
            byArtistSource.get(groupKey).push(row);
          }
        }
        if (typeof verifyNewSiteWorks === 'function') {
          for (const [groupKey, groupWorks] of byArtistSource) {
            if (blockedNewSite.has(groupKey)) continue;
            const incomplete = verifyNewSiteWorks({
              artistId: groupWorks[0].artist_id,
              works: groupWorks,
              stopAtFirst: true,
            });
            if (incomplete && incomplete.size > 0) blockedNewSite.add(groupKey);
          }
        }
      }
      const toRelease = [];
      for (const [key, work] of pending) {
        const order = okOrder.get(key);
        if (order === undefined) continue;
        if (work.initial_site === 1 && blockedNewSite.has(`${work.artist_id}:${work.source}`)) continue;
        toRelease.push([order, key, work]);
      }
      if (toRelease.length === 0) {
        return { released: [], pending: repository.countPendingWorks(roundId) };
      }
      if (toRelease.length > 1) toRelease.sort((a, b) => a[0] - b[0]);
      const now = clock();
      const apply = () => {
        for (const [, key, work] of toRelease) {
          repository.setWorkReleaseState(work.id, 'released', now);
          pending.delete(key);
          released.push(work);
        }
        // 637：只有同一画师自己的相似度失败残留才构成「部分发布」；
        // 其他画师仍在扫描不把已发布作品误标 partial（CLOSING-27）。
        const blockedArtists = new Set(Array.from(pending.values(), work => work.artist_id));
        for (const work of released) {
          if (blockedArtists.has(work.artist_id)) repository.setWorkReleaseState(work.id, 'partial_released', now);
        }
      };
      if (typeof repository.transaction === 'function') repository.transaction(apply);
      else apply();
      for (const artistId of new Set(released.map(work => work.artist_id))) onArtistProgress?.(artistId);
      const newSiteArtistIds = [...new Set(released.filter(work => work.initial_site === 1).map(work => work.artist_id))];
      if (newSiteArtistIds.length > 0) onNewSiteReleased?.({ artistIds: newSiteArtistIds, releasedAt: now });
      return { released: released.map((work) => work.id), pending: repository.countPendingWorks(roundId) };
    },

    // 636 读取面：已入流集合 / 待发布集合（消费方：本批测试与后续读取路由；B05 瀑布流消费 released）。
    releaseSet(roundId, artistId) {
      return repository.listWorksByState(roundId, ['released', 'partial_released'], artistId);
    },
    pendingSet(roundId, artistId) {
      return repository.listWorksByState(roundId, ['candidate', 'gate_pending'], artistId);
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
