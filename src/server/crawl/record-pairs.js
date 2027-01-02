import { stage } from './scheduler.js';
import { createSiteQueue } from '../platform/site-queue.js';

// 问题：原滑动窗口最多预取 6 张封面且强制单条串行等相似度算完才推进，导致多端口站点在等相似度时端口空转（Q=0）；
// 全站统一放宽为 12 封面预取 + 4 相似度并发，同作品加单作品锁防竞态，游标仍严格按原序提交。
const MAX_COVER_CONCURRENCY = 12;
const MAX_PAIR_CONCURRENCY = 4;
// 问题：解耦模式下原先仍逐条拆成 4 次零碎落库（admitSourceRecord + 绕队列直写 recordPageFact/recordWork + persist 更新 crawl_task），
// 导致大目录站点（D/Y 单画师 500–2000 条）持续抢锁并拖慢事件循环；改为每 64 条合并为 1 次 enqueueWrite 事务与 1 次进度落盘，
// 单批同步耗时保持在几毫秒内，批间由 onProcessed 让出事件循环。
const ADMIT_BATCH_SIZE = 64;

export function createRecordPairs({ repository, gates, admission, pairs, clock, publishing, decoupleSimilarity = false }) {
  // 1033/1038 单作品准入：统一准入（唯一权威）→ 候选登记（636(2) 只存候选）→
  // 确认真实尺寸（1038）→ 配对复用判定（1033），返回待配对引用（跳过或无尺寸返回 null）。
  async function admitRecord(task, record, { initialSite = false } = {}) {
    // 261-10 写盘/落库阶段（save）：统一准入事务内写 work/work_source/work_version 属确定落库写点，
    // 真实保存失败须标注 save，不得落成 type:null／「未知」（二审 r4 R4-B01）。
    const result = await stage('save', () =>
      admission.admitSourceRecord(record, { now: clock() })
    );
    // 259/E01/E02：本轮该 work 的 P 页事实＝一条按事件 id 定序的事实流（同一事实两种取值），
    // 判「最新页事实」只在 settlement.workFacts 一处；本处只按取数结果如实记录该事实，不判定。
    //   pagesPending（取页失败）→ 'page_facts_pending'；P 来源成功取得页全集（record.pages
    //   为数组）→ 'page_facts_known'（含 revisited 未变）。写函数＝repository.recordPageFact
    //   唯一权威（组合根补捞回调同用），按 crawl_work 真实行解析本轮任务行，不另造第二份
    //   appendTaskEvent 组装。与 kind='pair' 同属后台事实、不进失败/恢复时间线。
    // 页事实写入（repository.recordPageFact → appendTaskEvent）同属写盘/落库阶段（save）。
    await stage('save', () => {
      if (record.pagesPending) {
        repository.recordPageFact({ taskId: task.id, workId: result.workId, ts: clock(), kind: 'page_facts_pending' });
      } else if (record.source === 'P' && Array.isArray(record.pages)) {
        repository.recordPageFact({ taskId: task.id, workId: result.workId, ts: clock(), kind: 'page_facts_known' });
      }
    });
    // 136：本轮真实检查过的作品＝本轮登记行。revisited 作品同样被真实检查（准入比对已完成），
    // 必须留在检查数里；但已成功配对的旧作不得重新成为本轮发布候选——检查事实（checked）与
    // 发布候选（candidate）用不同 release_state 表示，发布集合仍按作品身份跨轮去重。
    // 637/GM-325：跳过与发布的唯一同口径判据＝该记录最新相似度回执（跨轮，crawl_task_event
    // kind='pair' 唯一表示）：最新回执成功才整条跳过；失败/缺失回执照常进候选/配对并落新回执。
    // 配对记录（pairs.findRecord）命中不构成跳过依据——有记录≠已成功（B05/B06 注入面语义不可预支）。
    // 问题：抓取阶段同步等待封面下载与相似度检索会导致缺封面的旧图阻塞站点抓取数十至数百秒；
    // 开启 decoupleSimilarity 后，抓取只负责元数据准入、页事实与候选登记，不再等待 pair 回执或触发封面/相似度。
    const alreadyPaired = result.result === 'revisited'
      && (decoupleSimilarity || repository.hasSuccessfulPairReceipt({ source: record.source, sourcePid: record.sourcePid }));
    // 261-09/10 写盘/落库阶段（save）：登记（repository.recordWork）失败标注 save。
    await stage('save', () => (alreadyPaired ? gates.recordChecked : gates.submitCandidate)({
      roundId: task.round_id,
      source: record.source,
      workId: result.workId,
      artistId: task.artist_id,
      initialSite,
    }));
    if (alreadyPaired || decoupleSimilarity) return null;
    // 1038：确认作品真实尺寸（响应自带逐作品/逐页尺寸事实）并通过统一准入后，
    // 才处理封面候选与相似度配对；无任何尺寸事实的记录不进配对。
    const firstSizedPage = record.pages?.findIndex((page) => page.resolution != null) ?? -1;
    if (record.resolution == null && firstSizedPage < 0) return null;
    return {
      workId: result.workId,
      source: record.source,
      sourcePid: record.sourcePid,
      resolution: record.resolution,
      pageKey: firstSizedPage < 0 ? result.pageKey ?? null : `p${firstSizedPage}`,
    };
  }

  async function processRecord(task, record, options = {}) {
    const ref = await admitRecord(task, record, options);
    if (!ref) return;
    await serializePair(workPairKey(task.id, ref.source, ref.workId), () => processPair(task, ref));
  }

  // 按端口并发度弹性预取封面（单口 width=1 时逐对串行；多口最高 12 封面预取 + 4 相似度并发），游标落账仍严格按原序提交。
  processRecord.batch = async function processCatalogRecords({
    task,
    records,
    start = 0,
    initialSite = false,
    concurrency = 1,
    beforeRecord,
    onProcessed,
    onBatchProgress,
    onBatchYield,
  }) {
    // 问题：解耦模式下不等待封面与相似度，将 ADMIT_BATCH_SIZE 条作品的准入、页事实、候选登记与进度游标
    // 合并进单次 enqueueWrite 事务（避免 recordPageFact/recordWork 绕队列直写，也避免 persist 再排一次写队列），
    // 实现数据与进度原子提交并将写队列排队次数减半，批间通过 onBatchYield/onProcessed 让出事件循环。
    if (decoupleSimilarity && typeof admission.admitSourceRecordSync === 'function') {
      const runBatchWrite = (fn) => (
        typeof repository.enqueueWrite === 'function'
          ? repository.enqueueWrite(fn)
          : typeof repository.transaction === 'function'
            ? Promise.resolve(repository.transaction(fn))
            : Promise.resolve(fn())
      );
      let next = start;
      while (next < records.length) {
        if (beforeRecord && !(await beforeRecord(next))) {
          return false;
        }
        const end = Math.min(next + ADMIT_BATCH_SIZE, records.length);
        const lastIndex = end - 1;
        await stage('save', () => runBatchWrite(() => {
          const now = clock();
          for (let i = next; i < end; i += 1) {
            const record = records[i];
            const result = admission.admitSourceRecordSync(record, { now });
            if (record.pagesPending) {
              repository.recordPageFact({ taskId: task.id, workId: result.workId, ts: now, kind: 'page_facts_pending' });
            } else if (record.source === 'P' && Array.isArray(record.pages)) {
              repository.recordPageFact({ taskId: task.id, workId: result.workId, ts: now, kind: 'page_facts_known' });
            }
            const alreadyPaired = result.result === 'revisited';
            (alreadyPaired ? gates.recordChecked : gates.submitCandidate)({
              roundId: task.round_id,
              source: record.source,
              workId: result.workId,
              artistId: task.artist_id,
              initialSite,
            });
          }
          onBatchProgress?.(lastIndex, records[lastIndex], now);
        }));
        next = end;
        if (onBatchProgress) {
          if (next < records.length) await onBatchYield?.();
        } else {
          await onProcessed(lastIndex, records[lastIndex], next < records.length);
        }
      }
      return true;
    }

    const width = Math.min(MAX_COVER_CONCURRENCY, Math.max(1, Number(concurrency) || 1));
    const pairWidth = width === 1 ? 1 : Math.min(MAX_PAIR_CONCURRENCY, width);
    const inFlight = [];
    let next = start;
    let stopped = false;
    let activePairs = 0;

    function launchPairs() {
      for (const item of inFlight) {
        if (activePairs >= pairWidth) break;
        if (!item.ref || item.pairPromise) continue;
        activePairs += 1;
        item.pairPromise = (async () => {
          try {
            const cover = await item.coverPromise;
            return await serializePair(workPairKey(task.id, item.ref.source, item.ref.workId),
              () => processPair(task, item.ref, cover));
          } finally {
            activePairs -= 1;
            launchPairs();
          }
        })();
        item.pairPromise.catch(() => {});
      }
    }

    async function fill() {
      while (inFlight.length < width && next < records.length && !stopped) {
        if (beforeRecord && !(await beforeRecord(next))) {
          stopped = true;
          break;
        }
        const index = next;
        const record = records[index];
        next += 1;
        const ref = await admitRecord(task, record, { initialSite });
        let coverPromise = null;
        if (ref) {
          // A queued cover may publish before this item reaches the ordered
          // writer. Keep its wake until processPair takes over the receipt.
          processing.set(ref, { artistId: task.artist_id, readyCovers: new Set(), prefetch: true });
          coverPromise = stage('cover', async () => pairs.cover(ref));
          coverPromise.catch(() => {});
        }
        inFlight.push({ index, record, ref, coverPromise, pairPromise: null });
      }
      launchPairs();
    }

    try {
      await fill();
      while (inFlight.length > 0) {
        launchPairs();
        const item = inFlight[0];
        if (item.ref) {
          await item.pairPromise;
        }
        inFlight.shift();
        await onProcessed(item.index, item.record, !stopped && next < records.length);
        await fill();
      }
      return !stopped;
    } catch (error) {
      for (const item of inFlight) processing.delete(item.ref);
      if (inFlight.length > 0) {
        await Promise.allSettled(inFlight.flatMap((item) => [item.coverPromise, item.pairPromise]).filter(Boolean));
      }
      throw error;
    }
  };

  const serializePair = createSiteQueue();
  const processing = new Map();
  // @state-holder crawl-cover-recovery-queue — coalesces concurrent onCoverReady signals per task/source key.
  const queuedRecovery = new Map();
  // @state-holder crawl-recent-pairs — tracks works paired during the current drain to avoid immediate duplicate retries.
  const recentlyPaired = new Set();
  const pairKey = (taskId, source) => `${taskId}/${source}`;
  const workPairKey = (taskId, source, workId) => `${taskId}/${source}/${workId}`;
  const workKey = (source, workId) => `${source}:${workId}`;

  async function processPair(task, ref, prefetchedCover = null) {
    recentlyPaired.add(workKey(ref.source, ref.workId));
    const receipt = processing.get(ref) ?? { artistId: task.artist_id, readyCovers: new Set() };
    receipt.prefetch = false;
    processing.set(ref, receipt);
    let initialCover = prefetchedCover;
    try {
      while (true) {
        const outcome = await recordPair(task, ref, initialCover);
        initialCover = null;
        if (outcome.similarityOk) return true;
        let matched = false;
        for (const id of outcome.pendingWorks) {
          if (receipt.readyCovers.delete(id)) matched = true;
        }
        if (!matched) return false;
      }
    } finally {
      processing.delete(ref);
    }
  }

  async function recordPair(task, ref, prefetchedCover = null) {
    const cover = prefetchedCover ?? await stage('cover', () => pairs.cover(ref));
    // An empty set of pairs can only complete admission after the work's own cover passes.
    const similarity = cover?.ok
      ? await stage('crawl', () => pairs.similarity({ ...ref, crawlRoundId: task.round_id }))
      : null;
    const pendingWorks = new Set(similarity?.pendingWorks);
    if (cover?.pending) pendingWorks.add(ref.workId);
    const similarityOk = Boolean(similarity?.ok) && pendingWorks.size === 0;
    await stage('save', () => repository.appendTaskEvent({
      taskId: task.id, ts: clock(), kind: 'pair',
      detail: {
        ...ref,
        coverOk: Boolean(cover?.ok),
        similarityOk,
        pendingWorks: [...pendingWorks],
      },
    }));
    return { pendingWorks, similarityOk };
  }

  // 问题：onCoverReady 恢复原先按单条串行且所有后续调用复用同一个顶层 promise，封面持续到达时会导致数百个 crawl.cover_ready 任务永久挂起占内存；
  // 改为按波次结算（本波完成即放行本波调用方），波内复用 MAX_PAIR_CONCURRENCY（4）并发配合单作品锁防竞态。
  function scheduleKeyRecovery(key, workId) {
    const existing = queuedRecovery.get(key);
    if (existing) {
      existing.workIds.add(workId);
      if (!existing.nextWave) existing.nextWave = Promise.withResolvers();
      return existing.nextWave.promise;
    }
    const firstWave = Promise.withResolvers();
    const entry = { workIds: new Set([workId]), nextWave: firstWave };
    const keyOf = row => pairKey(row.taskId, row.detail.source);
    queuedRecovery.set(key, entry);
    serializePair(key, async () => {
      try {
        // 同轮微任务内的突发 onCoverReady 信号合并进同一波次，避免重复触发同作品重试。
        await Promise.resolve();
        while (entry.workIds.size > 0) {
          const batchWorkIds = [...entry.workIds];
          entry.workIds.clear();
          const wave = entry.nextWave;
          entry.nextWave = null;
          try {
            const uniqueRows = new Map();
            for (const awaitedWorkId of batchWorkIds) {
              for (const row of repository.listPairReceiptsAwaitingCover(awaitedWorkId)) {
                if (keyOf(row) !== key) continue;
                const dedupKey = `${row.taskId}:${row.detail.source}:${row.detail.sourcePid}`;
                uniqueRows.set(dedupKey, row);
              }
            }
            if (uniqueRows.size > 0) {
              const items = [...uniqueRows.values()];
              const settledWorkIds = new Set();
              let cursor = 0;
              const workerCount = Math.min(MAX_PAIR_CONCURRENCY, items.length);
              await Promise.all(Array.from({ length: workerCount }, async () => {
                while (cursor < items.length) {
                  const { taskId, detail } = items[cursor++];
                  const { workId: targetWorkId, source, sourcePid, resolution, pageKey } = detail;
                  if (await serializePair(workPairKey(taskId, source, targetWorkId),
                    () => processPair(repository.getTask(taskId), { workId: targetWorkId, source, sourcePid, resolution, pageKey }))) {
                    settledWorkIds.add(targetWorkId);
                  }
                }
              }));
              if (settledWorkIds.size > 0) publishing.settle({ workIds: settledWorkIds });
            }
            wave?.resolve();
          } catch (err) {
            wave?.reject(err);
          }
        }
      } finally {
        if (queuedRecovery.get(key) === entry) queuedRecovery.delete(key);
        entry.nextWave?.resolve();
      }
    }).catch(() => {});
    return firstWave.promise;
  }

  async function onCoverReady({ workId, artistId = null }) {
    // 问题：解耦模式下抓取不再等待封面或 pair 回执，封面就绪回调直接返回，避免 crawl.cover_ready 堆积阻塞。
    if (decoupleSimilarity) return;
    // A cover can finish while similarity is still computing its pendingWorks;
    // record it on matching in-flight receipts instead of queueing behind serializePair.
    const targetArtistId = artistId ?? repository.workArtistId?.(workId) ?? null;
    const notifiedInFlight = new Set();
    for (const [ref, receipt] of processing) {
      if (receipt.prefetch && ref.workId !== workId) continue;
      if (targetArtistId === null || receipt.artistId === targetArtistId) {
        receipt.readyCovers.add(workId);
        if (!receipt.prefetch) notifiedInFlight.add(`${ref.source}:${ref.sourcePid}`);
      }
    }
    // 问题：作品仍在 processPair 的 while 重试循环中时，已通过 readyCovers 唤醒，若再进 scheduleKeyRecovery 会触发重复二次重算。
    const pending = repository.listPairReceiptsAwaitingCover(workId)
      .filter((row) => !notifiedInFlight.has(`${row.detail.source}:${row.detail.sourcePid}`));
    if (pending.length === 0) return;
    const keyOf = row => pairKey(row.taskId, row.detail.source);
    const keys = new Set(pending.map(keyOf));
    await Promise.all([...keys].map(key => scheduleKeyRecovery(key, workId)));
  }

  return {
    processRecord,
    processPair,
    onCoverReady,
    wasRecentlyPaired: (source, workId) => recentlyPaired.has(workKey(source, workId)),
    clearRecentlyPaired: () => recentlyPaired.clear(),
  };
}
