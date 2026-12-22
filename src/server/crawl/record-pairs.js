import { stage } from './scheduler.js';
import { createSiteQueue } from '../platform/site-queue.js';

export function createRecordPairs({ repository, gates, admission, pairs, clock, publishing }) {
  // 1033/1038 单作品处理：统一准入（唯一权威）→ 候选登记（636(2) 只存候选）→
  // 确认真实尺寸（1038）→ 配对复用判定（1033）→ 逐对串行执行（封面→相似度，拿到回执才落账）。
  async function processRecord(task, record, { initialSite = false } = {}) {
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
    if (alreadyPaired) return;
    // 1038：确认作品真实尺寸（响应自带逐作品/逐页尺寸事实）并通过统一准入后，
    // 才处理封面候选与相似度配对；无任何尺寸事实的记录不进配对。
    const firstSizedPage = record.pages?.findIndex((page) => page.resolution != null) ?? -1;
    if (record.resolution == null && firstSizedPage < 0) return;
    const ref = {
      workId: result.workId,
      source: record.source,
      sourcePid: record.sourcePid,
      resolution: record.resolution,
      pageKey: firstSizedPage < 0 ? result.pageKey ?? null : `p${firstSizedPage}`,
    };
    await serializePair(pairKey(task.id, ref.source), () => processPair(task, ref));
  }

  const serializePair = createSiteQueue();
  const processing = new Map();
  // @state-holder crawl-recent-pairs — tracks works paired during the current drain to avoid immediate duplicate retries.
  const recentlyPaired = new Set();
  const pairKey = (taskId, source) => `${taskId}/${source}`;
  const workKey = (source, workId) => `${source}:${workId}`;

  async function processPair(task, ref) {
    recentlyPaired.add(workKey(ref.source, ref.workId));
    const key = pairKey(task.id, ref.source);
    const receipt = {};
    processing.set(key, receipt);
    try {
      receipt.pendingWorks = await recordPair(task, ref);
    } finally {
      processing.delete(key);
    }
  }

  async function recordPair(task, ref) {
    const cover = await stage('cover', () => pairs.cover(ref));
    // An empty set of pairs can only complete admission after the work's own cover passes.
    const similarity = cover?.ok
      ? await stage('crawl', () => pairs.similarity({ ...ref, crawlRoundId: task.round_id }))
      : null;
    const pendingWorks = new Set(similarity?.pendingWorks);
    if (cover?.pending) pendingWorks.add(ref.workId);
    await stage('save', () => repository.appendTaskEvent({
      taskId: task.id, ts: clock(), kind: 'pair',
      detail: {
        ...ref,
        coverOk: Boolean(cover?.ok),
        similarityOk: Boolean(similarity?.ok) && pendingWorks.size === 0,
        pendingWorks: [...pendingWorks],
      },
    }));
    return pendingWorks;
  }

  async function onCoverReady({ workId }) {
    const pending = repository.listPairReceiptsAwaitingCover(workId);
    // A cover can finish while similarity is still computing its pendingWorks.
    const keyOf = row => pairKey(row.taskId, row.detail.source);
    const known = new Set(pending.map(keyOf));
    const active = new Map(processing);
    const keys = new Set([...active.keys(), ...known]);
    await Promise.all([...keys].map(key =>
      serializePair(key, async () => {
        if (!known.has(key) && !active.get(key).pendingWorks?.has(workId)) return;
        const rows = repository.listPairReceiptsAwaitingCover(workId).filter(row => keyOf(row) === key);
        if (!rows.length) return;
        for (const { taskId, detail } of rows) {
          const { workId, source, sourcePid, resolution, pageKey } = detail;
          await processPair(repository.getTask(taskId), { workId, source, sourcePid, resolution, pageKey });
        }
        publishing.settle();
      })));
  }

  return {
    processRecord,
    processPair,
    onCoverReady,
    wasRecentlyPaired: (source, workId) => recentlyPaired.has(workKey(source, workId)),
    clearRecentlyPaired: () => recentlyPaired.clear(),
  };
}
