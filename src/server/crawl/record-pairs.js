import { stage } from './scheduler.js';
import { createSiteQueue } from '../platform/site-queue.js';

const MAX_COVER_CONCURRENCY = 6;

export function createRecordPairs({ repository, gates, admission, pairs, clock, publishing }) {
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
    const alreadyPaired = result.result === 'revisited'
      && repository.hasSuccessfulPairReceipt({ source: record.source, sourcePid: record.sourcePid });
    // 261-09/10 写盘/落库阶段（save）：登记（repository.recordWork）失败标注 save。
    await stage('save', () => (alreadyPaired ? gates.recordChecked : gates.submitCandidate)({
      roundId: task.round_id,
      source: record.source,
      workId: result.workId,
      artistId: task.artist_id,
      initialSite,
    }));
    if (alreadyPaired) return null;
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
    await serializePair(pairKey(task.id, ref.source), () => processPair(task, ref));
  }

  // 多端口下按受控滑动窗口并发预取同画师封面，相似度与游标落账仍按原序串行提交。
  processRecord.batch = async function processCatalogRecords({
    task,
    records,
    start = 0,
    initialSite = false,
    concurrency = 1,
    beforeRecord,
    onProcessed,
  }) {
    const width = Math.min(MAX_COVER_CONCURRENCY, Math.max(1, Number(concurrency) || 1));
    const inFlight = [];
    let next = start;
    let stopped = false;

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
          coverPromise = stage('cover', () => pairs.cover(ref));
          coverPromise.catch(() => {});
        }
        inFlight.push({ index, record, ref, coverPromise });
      }
    }

    try {
      await fill();
      while (inFlight.length > 0) {
        const item = inFlight.shift();
        if (item.ref) {
          const cover = await item.coverPromise;
          await serializePair(pairKey(task.id, item.ref.source), () => processPair(task, item.ref, cover));
        }
        await onProcessed(item.index, item.record);
        await new Promise(setImmediate);
        await fill();
      }
      return !stopped;
    } catch (error) {
      if (inFlight.length > 0) {
        await Promise.allSettled(inFlight.map((item) => item.coverPromise).filter(Boolean));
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
  const workKey = (source, workId) => `${source}:${workId}`;

  async function processPair(task, ref, prefetchedCover = null) {
    recentlyPaired.add(workKey(ref.source, ref.workId));
    const key = pairKey(task.id, ref.source);
    const receipt = { artistId: task.artist_id, readyCovers: new Set() };
    processing.set(key, receipt);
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
      processing.delete(key);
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

  function scheduleKeyRecovery(key, workId) {
    const existing = queuedRecovery.get(key);
    if (existing) {
      existing.workIds.add(workId);
      return existing.promise;
    }
    const entry = { workIds: new Set([workId]), promise: null };
    const keyOf = row => pairKey(row.taskId, row.detail.source);
    const promise = serializePair(key, async () => {
      try {
        while (entry.workIds.size > 0) {
          const batchWorkIds = [...entry.workIds];
          entry.workIds.clear();
          const uniqueRows = new Map();
          for (const awaitedWorkId of batchWorkIds) {
            for (const row of repository.listPairReceiptsAwaitingCover(awaitedWorkId)) {
              if (keyOf(row) !== key) continue;
              const dedupKey = `${row.taskId}:${row.detail.source}:${row.detail.sourcePid}`;
              uniqueRows.set(dedupKey, row);
            }
          }
          if (!uniqueRows.size) continue;
          const settledWorkIds = new Set();
          for (const { taskId, detail } of uniqueRows.values()) {
            const { workId: targetWorkId, source, sourcePid, resolution, pageKey } = detail;
            if (await processPair(repository.getTask(taskId), { workId: targetWorkId, source, sourcePid, resolution, pageKey })) {
              settledWorkIds.add(targetWorkId);
            }
          }
          if (settledWorkIds.size > 0) publishing.settle({ workIds: settledWorkIds });
        }
      } finally {
        if (queuedRecovery.get(key) === entry) queuedRecovery.delete(key);
      }
    });
    entry.promise = promise;
    queuedRecovery.set(key, entry);
    return promise;
  }

  async function onCoverReady({ workId, artistId = null }) {
    // A cover can finish while similarity is still computing its pendingWorks;
    // record it on matching in-flight receipts instead of queueing behind serializePair.
    const targetArtistId = artistId ?? repository.workArtistId?.(workId) ?? null;
    for (const receipt of processing.values()) {
      if (targetArtistId === null || receipt.artistId === targetArtistId) {
        receipt.readyCovers.add(workId);
      }
    }
    const pending = repository.listPairReceiptsAwaitingCover(workId);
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
