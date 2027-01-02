// B05 M5 轮次编排（GM-300/301/302/303/304/319/320）：建轮冻结成员与相关抓取轮身份；
// 配对清单经 planPairs；逐对经统一 EXEC；完成判定＝页对终态＋相关轮 settle（画师维度三条件）；
// 完成＝orderChanged(完成前生效簇投影键, 本轮最终簇投影键) 决定 reordered 并发唯一完成事件；
// 比较范围＝本轮所属画师（建轮时冻结的成员），勾选只决定显示什么，不参与本轮事实。
// 完成是终态：runPending 只推进 running 轮，已完成轮不再重算、不再发事件（GM-301/320）。
// 服务器侧无自有定时器／轮询；推进入口全部汇入 runPending。

import { setImmediate as yieldTurn } from 'node:timers/promises';
import { canonicalPairKey, planPairs } from './pairing.js';
import { buildClusters, changedClusterOf, clusterKey, orderChanged } from './cluster.js';

export function createSimilarityRunner({
  repository,
  executor,
  publish,
  cardsOf,
  admittedPagesOf = cardsOf,
  orderOf,
  visibleArtistIdsOf,
  relatedRoundOf,
  roundSettledOf,
  warmAdmitted,
  reconcileStrongDuplicates = null,
  dedupLinksOf = null,
  isImportPending = () => false,
}) {
  // 逐轮在途标记：页对落账会同步回调本编排（组合根把 subscribePairCompleted 接到 runPending），
  // 而 runRound 自身也在落账——不加标记就会在等待期间被重入、同一轮反复完成（GM-301/320）。
  // 同一时刻只有一条链在跑某一轮；其余调用直接跳过，由在跑的链推进到终态。
  const inFlight = new Set();
  // 问题：resume 原先无上限并发启动全部 running 轮（单画师 13 轮并发扫 1250 万行历史对导致内存暴涨和 500ms 卡顿）；
  // 按画师串行互斥并限制 resume 跨画师并发上限为 2。
  const MAX_RESUME_CONCURRENCY = 2;
  const artistTail = new Map();

  function notify(detail) {
    publish(detail);
  }

  function clustersOfProjection(artistId) {
    const round = repository.getLatestCompletedRound(artistId);
    return round ? repository.listClusters(round.roundId) : [];
  }

  function plan(artistId, cards, skipped, batchSize) {
    const previousFacts = cards.length < 2 ? [] : repository.listCompletedPairFacts(artistId,
      batchSize ? { membership: true, batchSize } : { matchesOnly: true });
    return planPairs({ cards, previousFacts, skipped, batchSize });
  }

  function clustersOf(artistId, pages, roundId) {
    const facts = [
      ...repository.listPairFacts(roundId, { matchesOnly: true }),
      ...plan(artistId, pages).reused,
    ];
    return buildClusters({ artistId, pages, pairFacts: facts });
  }

  async function* pendingOf({ artistId, pages }, skipped) {
    if (!pages.some(page => page.qualifiedNew === 1)) return;
    const batches = plan(artistId, pages, skipped, 256).pending;
    let count = 0;
    for (const batch of batches) {
      if (count++ || !batch.length) await yieldTurn();
      yield* batch;
    }
  }

  async function hasPending(state, skipped) {
    const result = !(await pendingOf(state, skipped).next()).done;
    return result;
  }

  async function* pendingBatchesOf({ artistId, pages }, skipped) {
    if (!pages.some(page => page.qualifiedNew === 1)) return;
    for (const batch of plan(artistId, pages, skipped, 256).pending) yield batch;
  }

  // 物化只写 running 轮：陈旧入口的事务内条件读失败即零变更。
  // 同一物化既是持久化结果，也是逐组事件的 before/after 来源：投影相对上一次物化有变化
  // 才发一条 similarity-group；clusterCount 取同一次 listClusters 的当前集合大小（F-12）。
  function materialize(state) {
    const materialized = repository.materializeRunningClusters({
      roundId: state.roundId,
      build: (pages) => clustersOf(state.artistId, pages, state.roundId),
    });
    if (!materialized) return;
    const changed = changedClusterOf(materialized.before, materialized.after);
    if (!changed) return;
    notify({
      kind: 'similarity-group',
      artistId: state.artistId,
      roundId: state.roundId,
      clusterId: changed.id,
      clusterCount: materialized.after.length,
    });
  }

  async function ensurePairs(state, skipped) {
    // 问题：单轮内每个新页都要和全部旧页两两比对，原先每批丢弃封面缓存导致反复读盘；在单轮生命周期内复用 2KB 指纹表，批大小扩到 256 减少写事务次数。
    const fingerprintCache = new Map();
    let batchCount = 0;
    for await (const batch of pendingBatchesOf(state, skipped)) {
      if (batchCount++ > 0) await yieldTurn();
      if (!repository.readRunningRound({ roundId: state.roundId, statusOnly: true })) return false;
      for (let offset = 0; offset < batch.length; offset += 256) {
        const pairs = batch.slice(offset, offset + 256);
        let result;
        try {
          result = await ensureBatch(pairs, {
            artistId: state.artistId, roundId: state.roundId, origin: 'new',
            continueOnCoverFailure: true,
            fingerprintCache,
          });
        } catch {
          return false;
        }
        for (const item of result.skipped) skipped.add(canonicalPairKey(item.pair));
        if (!repository.readRunningRound({ roundId: state.roundId, statusOnly: true })) return false;
      }
    }
    return true;
  }

  async function ensureBatch(pairs, context) {
    if (typeof executor.ensureBatch === 'function') return executor.ensureBatch(pairs, context);
    const completed = [];
    const skipped = [];
    let count = 0;
    for (const pair of pairs) {
      try {
        const fact = await executor.ensure(pair, context);
        if (fact) completed.push(fact);
      } catch (error) {
        if (!['cover_pending', 'cover_unavailable'].includes(error?.code)) throw error;
        skipped.push({ pair, error });
      }
      if (++count % 32 === 0) await yieldTurn();
    }
    return { completed, skipped };
  }

  // 完成判定（纯）：完成前生效簇投影 vs 完成后的簇投影，只比可见序列。
  // 范围＝当前可见全流（勾选画师）∪ 本轮画师：RUN-02 要求按实际全流是否重排报提示——
  // 只投影轮所属画师会漏掉跨画师块位移；并入本轮画师保证轮进行中被取消勾选时
  // 该画师仍在两次投影中，不会退化成空序对空序（GM-319/320）。
  // 「后」投影只替换本轮画师的簇：其他画师仍取各自当前生效簇，否则同一簇块被全流
  // 投影重复展开、长度差异会被误报成重排（r2 F4）。
  function reorderedBy(ownerArtistId, finalClusters) {
    const selected = visibleArtistIdsOf?.() ?? [];
    const scope = selected.includes(ownerArtistId) ? selected : [...selected, ownerArtistId];
    const keysOf = (entries) => entries.map((entry) => clusterKey(entry.card));
    const afterClustersOf = (artistId) => (artistId === ownerArtistId ? finalClusters : clustersOfProjection(artistId));
    // Both orders belong to the same completion transaction. Only clusters change.
    let inventory;
    const snapshot = load => inventory ??= load();
    const linksOf = dedupLinksOf ?? (() => []);
    const beforeKeys = keysOf(orderOf({ artistIds: scope, snapshot, clustersOf: clustersOfProjection, dedupLinksOf: linksOf }));
    const afterKeys = keysOf(orderOf({ artistIds: scope, snapshot, clustersOf: afterClustersOf, dedupLinksOf: linksOf }));
    return orderChanged(beforeKeys, afterKeys);
  }

  async function runPending({ artistId, crawlRoundId, selectedArtistIds } = {}) {
    // A selected artist may have reused a completed round before this crawl discovered new pages.
    if (selectedArtistIds) startForSelection(selectedArtistIds, { crawlRoundId });
    // 两种入口同一读面：按画师（逐账号推进）或按抓取轮（结算驱动）；范围语义只在持久层实现。
    const rounds = repository.listRunningRounds({ artistId, crawlRoundId });
    for (const round of rounds) {
      await runRoundOnce(round);
    }
  }

  async function runRoundOnce(round) {
    if (isImportPending() || inFlight.has(round.id)) return;
    const artistId = round.artistId ?? repository.readRunningRound({ roundId: round.id, statusOnly: true })?.artistId;
    if (artistId == null) return;
    inFlight.add(round.id);
    const prev = artistTail.get(artistId) ?? Promise.resolve();
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    const tail = prev.then(() => gate);
    artistTail.set(artistId, tail);
    try {
      await prev;
      if (isImportPending()) return;
      await runRound(round);
    } finally {
      inFlight.delete(round.id);
      release();
      if (artistTail.get(artistId) === tail) artistTail.delete(artistId);
    }
  }

  async function runRound(round) {
    // 入口行只是身份；推进一律先做持久层事务内条件读（status='running' ＋ 当前页集）。
    const start = repository.readRunningRound({ roundId: round.id });
    if (!start) return;
    // 问题：同一画师跨多轮抓取会堆积多条旧 running 相似轮（如单画师堆积 13 轮），每次推进都逐轮重扫千万级历史页对并重复聚类；
    // 当同画师已存在更新的 running 相似轮（且其关联抓取轮更新）时，旧轮已被新轮完整覆盖，直接沿用现有簇投影收口并通知前端清理，不再重复扫描与物化。
    if (start.relatedRoundId != null && typeof repository.listRunningRounds === 'function') {
      const supersededByNewer = repository.listRunningRounds({ artistId: start.artistId })
        .some((other) => other.id > start.roundId && other.relatedRoundId != null && other.relatedRoundId > start.relatedRoundId);
      if (supersededByNewer) {
        const done = repository.completeRound({
          roundId: round.id,
          build: () => clustersOfProjection(start.artistId),
          decide: () => false,
        });
        if (done) {
          notify({ kind: 'similarity-complete', artistId: start.artistId, roundId: round.id, reordered: false });
        }
        return;
      }
    }
    const skipped = new Set();
    if (!await ensurePairs(start, skipped)) return;
    const state = repository.readRunningRound({ roundId: round.id });
    if (!state) return;
    if (state.pages.length) materialize(state);
    const settle = state.relatedRoundId == null
      ? true
      : roundSettledOf({ artistId: state.artistId, crawlRoundId: state.relatedRoundId });
    if (!settle || await hasPending(state, skipped)) return;
    const finalPages = repository.expandRunningRound({ roundId: round.id, pages: cardsOf(state.artistId) });
    if (!finalPages) return;
    // 扩展成员后先把新增的必要对跑完，再以最新页集重算待配对；仍有余对不得结算。
    const expanded = { artistId: state.artistId, roundId: round.id, pages: finalPages };
    if (!await ensurePairs(expanded, skipped)) return;
    const finalState = repository.readRunningRound({ roundId: round.id });
    if (!finalState) return;
    if (await hasPending(finalState, skipped)) {
      materialize(finalState);
      return;
    }
    if (reconcileStrongDuplicates) {
      try { await reconcileStrongDuplicates(finalState.artistId); } catch { /* 强同图复核异常不阻断轮次结算 */ }
    }
    // 最终簇与状态迁移同一事务：页集在该事务内一次读定，陈旧入口拿不到 running 即零变更。
    const done = repository.completeRound({
      roundId: round.id,
      build: (pages) => clustersOf(finalState.artistId, pages, round.id),
      decide: (clusters) => reorderedBy(finalState.artistId, clusters),
    });
    // 完成通知只随 running→completed 那次迁移发出：后到链受影响 0 行，不重复通知（GM-301/320）。
    if (!done) return;
    notify({ kind: 'similarity-complete', artistId: finalState.artistId, roundId: round.id, reordered: done.reordered });
  }

  function startForSelection(artistIds, { crawlRoundId } = {}) {
    const roundIdByArtist = {};
    if (isImportPending()) return roundIdByArtist;
    for (const artistId of artistIds) {
      const relatedRoundId = relatedRoundOf(artistId);
      if (crawlRoundId !== undefined &&
          (relatedRoundId !== crawlRoundId || !repository.getLatestCompletedRound(artistId))) continue;
      const admittedPages = admittedPagesOf(artistId, relatedRoundId);
      const result = repository.startRound({
        artistId, relatedRoundId, reuseCompleted: true,
        // Reusing a running/completed round never materializes a full artist view.
        get cards() { return cardsOf(artistId); },
        admittedPages,
      });
      roundIdByArtist[artistId] = result.roundId;
      if (!result.reused) {
        notify({ kind: 'similarity-started', artistId, roundId: result.roundId, clusterCount: 0 });
        if (warmAdmitted) warmAdmitted(artistId, admittedPages);
      }
    }
    return roundIdByArtist;
  }

  return {
    busyCount: () => inFlight.size,
    startForSelection,
    resume() {
      // 恢复只看持久层的 running 轮：不重开页面、不依赖当前勾选（GM-304）。
      const queue = repository.listRunningRounds();
      let cursor = 0;
      const workers = Math.min(MAX_RESUME_CONCURRENCY, queue.length);
      for (let i = 0; i < workers; i += 1) {
        (async () => {
          while (cursor < queue.length) {
            const round = queue[cursor++];
            await runRoundOnce(round).catch(() => {});
          }
        })();
      }
    },
    runPending,
  };
}
