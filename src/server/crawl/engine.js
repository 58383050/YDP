import { createRecordPairs } from './record-pairs.js';
import { createSiteQueue } from '../platform/site-queue.js';
import { createTaskDrain, pendingGroups } from './task-drain.js';
import { stage } from './scheduler.js';
import { createPublishing } from './publishing.js';
import { processedFact, exhaustedFact } from './source-progress.js';
import { createFetchFacts } from './fetch-facts.js';
import { pixivDetailFact } from './pixiv-detail-fact.js';
import { abortArtist } from './abort-artist.js';
import { createRescanRunner } from './rescan-runner.js';
import { createGateRecovery } from './gate-recovery.js';
import {
  DEFAULT_MAX_AUTO_RETRIES,
  DEFAULT_RETRY_BASE_MS,
  DEFAULT_RETRY_MAX_MS,
  DEFAULT_RUNNING_TIMEOUT_MS,
} from './retry-policy.js';
// 执行编排（seq 615/621/626/632/1032/1033/1038 落点 E；方案 §8.2/§8.3）。
// 职责：任务执行循环（取数→统一准入→候选→逐对配对→进度持久化）、任务调度 drain、
// 重扫队列执行编排（626 等增量、631 FIFO、632 独立重试）。本文件不发起任何网络请求、
// 不开 socket：出网只经注入的取数链（platform/works/record-fetcher → 平台适配器 →
// platform/http-get.js 唯一出网点；P 路径经端口池 tier:'background'，方案 §11 P2）；
// 相似检索与封面缓存的被调方（B05/B06）经组合根注入 pairs，本文件只编排次序与回执落账，
// 不复制其本体（§10.4 承担链）。
export function createEngine({
  repository,
  rounds,
  scheduler,
  gates,
  admission,
  fetchRecords,
  authorization,
  pixivCapacity,
  siteCapacity,
  accountsOf,
  pairs,
  clock = Date.now,
  publishPanel,
  publishCrawl,
  onArtistProgress,
  verifyNewSiteWorks = null,
  isImportPending = () => false,
  runningTimeoutMs = DEFAULT_RUNNING_TIMEOUT_MS,
  retryBaseBackoffMs = DEFAULT_RETRY_BASE_MS,
  retryMaxBackoffMs = DEFAULT_RETRY_MAX_MS,
  maxAutoRetries = DEFAULT_MAX_AUTO_RETRIES,
}) {
  // 261-09/261-10（SR-B02）：失败类型＝真实失败阶段，由「代码位置/阶段」在 stage() 包裹处
  // 显式标注，不按 reason 字符串猜（grep 证据见 artifacts/B04/m6-fix-r3.md）。可达生产写入方：
  //   crawl ← fetchRecordsFor（拉取记录）/ pairs.similarity（相似度取数）｜cover ← pairs.cover（封面获取）｜
  //   save ← admission.admitSourceRecord（准入事务写 work/work_source/work_version）与 repository 写（写盘/落库）。
  // 任务执行异常一律在 executeTask 唯一落库点只经唯一写者 scheduler.failRetryable 写 detail.type
  //（有阶段按真实 failureStage；无阶段的意外错误传 null→「未知」，不臆造类型、不外抛）；
  // task-view.js 只把 type 投影到顶层，UI 只经 failureLabel 取标签，不在投影层二次判定。
  // 本批无「原图下载」执行路径，不设 original 阶段/标签（F04 不留不可达分支）；
  // 261-10「原图下载」按未实现登记去向（见 m6-fix-r3.md 未改清单），不以标签冒充已实现。

  // 发布/结算编排按功能边界拆入 publishing.js（CLOSING-27 F-05）：资格判定、逐画师发布、
  // 入流与关轮只有一个权威入口，启动补发与任务收尾共用；导入暂停随同一入口。
  const publishing = createPublishing({ prioritizeArtists: scheduler.prioritizeArtists, repository, gates, rounds, isImportPending, accountsOf });

  // recordFetcher 为 P 走授权身份与端口池，为 D/Y 走各自的固定出口。
  // onCatalog：P 的候选 ID 列表一取得即回报（候选总数是独立于逐作品详情的真实事实）。
  async function fetchRecordsFor(account, options = {}) {
    if (account.platform === 'P') {
      const auth = await authorization();
      // 137/139：未发请求的失败如实保留具体原因键（不写成通用取数失败，也不冒充列表证据）。
      if (!auth) throw Object.assign(new Error('no_credential'), { reason: 'no_credential' });
      return fetchRecords('P', account.accountUid, auth.accountUid, {
        ...options, detailAccountUids: auth.detailAccountUids,
      });
    }
    return fetchRecords(account.platform, account.accountUid, undefined, {
      catalogTag: account.catalogTag,
      ...options,
    });
  }

  const waitingForPort = new Set();
  const { processRecord, processPair, onCoverReady, wasRecentlyPaired, clearRecentlyPaired } = createRecordPairs({
    repository, gates, admission, pairs, clock, publishing,
  });
  const recoverGatePending = createGateRecovery({
    prioritizeArtists: scheduler.prioritizeArtists, repository, processPair, publishing, isImportPending, wasRecentlyPaired, verifyNewSiteWorks,
  });

  function markFirstFullIfComplete(account, fact) {
    if (account.first_full_done === 0 && fact?.exhausted && !fact.incomplete && fact.outcome === 'ok') {
      repository.setAccountFirstFullDone(account.id, true, account);
      account.first_full_done = 1;
    }
  }

  // 单任务执行。进度游标 {account, record} 先行持久化再步进（621/D019-3）：
  // 异常中断与插队让位都从合法持久化进度恢复，不重抓已完成作品、不重算已完成相似度。
  async function executeTask(task, rescanId, accounts = accountsOf(task.artist_id), siteDone, assignedGroups, deferred, siteStarted, isStale = () => false, signal) {
    const stale = () => isStale?.() === true || signal?.aborted === true;
    const round = repository.getRound(task.round_id);
    const progress = task.progress_json ? JSON.parse(task.progress_json) : { account: 0, record: 0 };
    // 135—142/203：逐账号取数事实随进度同一条记录持久化（progress_json 是唯一载体）。
    // 事实只描述「本轮真实发生了什么」：取到多少条、处理到哪、是否走完、取数结果与观测时刻；
    // 不据此推算任何统计数（计数口径仍只在 counters.js）。
    const hasExisting = progress.hasExisting ?? (repository.artistHasPriorSiteOrWorks?.(task.artist_id) === true);
    const state = {
      ...(progress.firstOnly && { firstOnly: true }),
      hasExisting,
      account: progress.account ?? 0,
      record: progress.record ?? 0,
      facts: { ...(progress.facts ?? {}) },
    };
    const touch = () => {
      if (stale()) return;
      const now = clock();
      repository.touchTask?.(task.id, now);
      if (rescanId != null) repository.touchRescan?.(rescanId, now);
    };
    const persist = (patch = {}) => {
      if (stale()) return;
      return stage('save', () => {
        const now = clock();
        const updated = repository.updateTask(task.id, {
          progressJson: JSON.stringify({ ...state, ...patch }),
          updatedAt: now,
        });
        if (rescanId != null) repository.touchRescan?.(rescanId, now);
        return updated;
      });
    };
    let activeSource = null;
    const facts = createFetchFacts({ clock, persist, state });
    try {
      // 轮次置 running 是确定落库写点，纳入唯一 try 并标 save（R5-B01）。
      if (round && round.status === 'open') await stage('save', () => repository.setRoundStatus(round.id, 'running'));
      let yielding = false;
      let portUnavailable = deferred?.length > 0;
      const fetchBySite = createSiteQueue();
      const groups = assignedGroups ?? pendingGroups(accounts, progress);
      const results = await Promise.allSettled([...groups].map(([site, indices]) => {
        let released = false;
        const releaseSite = () => { if (!released) { released = true; siteDone?.(site); } };
        return runSite(site, indices, releaseSite).finally(releaseSite);
      }));

      async function runSite(site, indices, releaseSite) {
        let stopped = false;
        let pendingCatalogs = indices.length;
        const markCatalogDone = () => { if (--pendingCatalogs <= 0 && site === 'Y') releaseSite(); };
        const visits = await Promise.allSettled(indices.map(async a => {
          const factKey = facts.keyOf(accounts[a]);
          const prior = progress.facts?.[factKey];
          if (a < progress.account && !progress.facts) return markCatalogDone();
          const start = prior?.processed ?? (a === progress.account ? progress.record : 0);
          let catalogDone = false;
          const finishCatalog = () => { if (!catalogDone) { catalogDone = true; markCatalogDone(); } };
          let readPromise;
          await fetchBySite(accounts[a].platform, () => {
            if (stopped) return;
            const fetched = Promise.withResolvers();
            const onCatalogFetched = () => { finishCatalog(); fetched.resolve(); };
            readPromise = readCatalog(a, factKey, onCatalogFetched).catch((error) => {
              stopped = true;
              fetched.resolve();
              if (rescanId == null && error.outcome === 'no_eligible_port' && error.listReached === false) {
                portUnavailable = true;
                return undefined;
              }
              throw error;
            }).then((rows) => { fetched.resolve(); return rows; });
            return fetched.promise;
          });
          const records = readPromise ? await readPromise : undefined;
          if (records) await processCatalog(a, factKey, records, start);
        }));
        const failure = visits.find(result => result.status === 'rejected');
        if (failure) throw failure.reason;
      }
      const failed = results.findIndex(result => result.status === 'rejected');
      if (failed !== -1) {
        activeSource = [...groups.keys()][failed];
        throw results[failed].reason;
      }
      if (stale() || repository.getTask(task.id).status === 'failed_terminal') return;
      if (portUnavailable && !yielding) {
        await stage('save', () => repository.updateTask(task.id, { status: 'queued', updatedAt: clock() }));
        if (rescanId == null && (!deferred?.length || deferred.every(site => !(site === 'P' ? pixivCapacity() : siteCapacity(site))))) {
          waitingForPort.add(task.id);
        }
        return;
      }
      if (yielding) {
        await stage('save', () => repository.updateTask(task.id, { status: 'yielding', updatedAt: clock() }));
        return;
      }

      async function readCatalog(a, factKey, onCatalogFetched) {
        if (stale() || yielding || repository.getTask(task.id).status === 'failed_terminal') return;
        // 341—347/362—364/383：批次参与身份＝真实对该来源发起抓取（新增 0 仍算参与；
        // 未参与不入列）。只登记身份，不在此计新增（口径唯一权威＝counters.js）。
        if (round != null) {
          await stage('save', () => repository.recordParticipation({
            batchId: round.batch_id,
            artistId: task.artist_id,
            source: accounts[a].platform,
            at: clock(),
          }));
        }
        // 261-09/10 抓取取数阶段（crawl）：拉取记录失败标注 crawl。
        let records;
        // 137：本轮列表接口是否真的到达（候选 ID 已回报）；失败时证据只认这一事实。
        let catalogSeen = false;
        try {
          records = await stage('crawl', () => fetchRecordsFor(accounts[a], {
            signal,
            onStart: () => siteStarted?.(accounts[a].platform),
            onProgress: touch,
            onCatalogFetched,
            // 137：候选 ID 列表一取得即是本轮真实事实（候选总数），不等逐作品详情全部返回；
            // 详情仍在途时如实显示「已取得候选、已处理 0」，而不是整段未知。
            onCatalog: (illustIds) => {
              catalogSeen = true;
              return facts.catalog(factKey, illustIds);
            },
          }));
        } catch (err) {
          if (stale()) return;
          // 取数失败也是本轮真实事实：如实记录后按原路径失败（不改失败语义）。
          await facts.failed(factKey, accounts[a].platform, err, { catalogSeen });
          throw err;
        }
        if (stale() || repository.getTask(task.id).status === 'failed_terminal') return;
        await facts.fetched(factKey, accounts[a].platform, records);
        await stage('save', () => {
          repository.appendTaskEvent({
            taskId: task.id, ts: clock(), kind: 'source_fetched', detail: { source: accounts[a].platform },
          });
          for (const record of records) {
            if (record.onlineValidDetail !== undefined) repository.appendTaskEvent({
              taskId: task.id, ts: clock(), kind: 'p_valid_detail',
              detail: pixivDetailFact(record),
            });
          }
        });
        return records;
      }

      async function processCatalog(a, factKey, records, start) {
        let boundaryQueuedRows = [];
        let competingRows = new Set();
        let boundaryQueueCount = null;
        let boundaryChecked = false;
        let boundaryYield = false;
        const platform = accounts[a].platform;
        const ports = platform === 'P' ? pixivCapacity?.() : siteCapacity?.(platform);
        const completed = await processRecord.batch({
          task,
          records,
          start,
          initialSite: hasExisting && accounts[a].first_full_done === 0,
          concurrency: ports,
          async beforeRecord(r) {
            if (r === start) {
              state.account = a;
              state.record = start;
              await persist();
            }
            const current = repository.getTask(task.id);
            if (stale() || current.status === 'failed_terminal') return false;
            if (yielding) return false;
            const queuedCount = task.tier === 1
              ? 0
              : repository.countTasksByStatus(['queued']).queued;
            if (!boundaryChecked || queuedCount !== boundaryQueueCount) {
              boundaryQueuedRows = task.tier === 1
                ? []
                : repository.queuedPriorities(undefined, task.tier);
              competingRows = new Set(boundaryQueuedRows
                .filter(other => other.artist_id !== task.artist_id && !waitingForPort.has(other.id))
                .filter(other => pendingGroups(
                  accountsOf(other.artist_id),
                  JSON.parse(other.progress_json ?? '{}'),
                ).has(platform))
                .map(other => other.id));
              boundaryQueueCount = queuedCount;
              boundaryChecked = true;
              boundaryYield = scheduler.atBoundary(current, {
                competes: other => competingRows.has(other.id),
                defer: true,
                queuedRows: boundaryQueuedRows,
              });
            } else {
              boundaryYield = scheduler.atBoundary(current, {
                cachedResult: boundaryYield,
                defer: true,
                queuedRows: boundaryQueuedRows,
              });
            }
            if (boundaryYield) {
              yielding = true;
              return false;
            }
            return true;
          },
          async onProcessed(r, record) {
            state.account = a;
            state.record = r + 1;
            state.facts[factKey] = processedFact(state.facts[factKey], {
              processed: r + 1, cursor: record.sourcePid,
            });
            await persist();
          },
        });
        if (!completed) return;
        // 该账号本轮取数已走完（不是「整个任务完成」）：遍历结束只对这一来源成立。
        state.account = a;
        state.record = records.length;
        const fact = exhaustedFact(state.facts[factKey], { processed: records.length });
        if (records.some(record => record.pagesPending || record.onlineValidDetail === false)) fact.incomplete = true;
        state.facts[factKey] = fact;
        await persist();
        await stage('save', () => markFirstFullIfComplete(accounts[a], fact));
      }
      // R5-B01：complete（任务置 done）与 afterTask（发布/结算/关轮）同属确定落库写点，
      // 纳入唯一 try；complete 整体标 save，afterTask 逐处核后仅把函数体内真实写各自标 save，
      // 不整体包裹其查询决策（保留无阶段意外 → null／「未知」）。
      // 719：收尾写 done 前复核真实状态；已被终止的任务不得被完成写回 done。
      const finished = await stage('save', () => repository.transaction(() => {
        if (stale() || repository.getTask(task.id).status === 'failed_terminal') return false;
        // 取数期间可能又绑定账号。保留已完成游标，回队后只领取尚未走完的账号。
        if (rescanId == null && pendingGroups(accountsOf(task.artist_id), state).size) {
          repository.updateTask(task.id, { status: 'queued', updatedAt: clock() });
          return false;
        }
        for (const account of accounts) {
          markFirstFullIfComplete(account, state.facts[facts.keyOf(account)]);
        }
        scheduler.complete(task.id);
        if (rescanId != null) repository.updateRescan(rescanId, { status: 'done', now: clock() });
        return true;
      }));
      if (!finished) return;
      publishing.afterTask(task);
      onArtistProgress?.(task.artist_id);
    } catch (err) {
      // 615：单画师失败不卡其余画师——本任务置失败可重试，控制权交还调度 drain；
      // 且任何异常都不得逃出本函数（runTasks / enqueueRescan 的调用方正常返回）。
      // 719：已被终止（移除画师）的任务不得被失败写点复活为可重试或重排。
      if (stale() || repository.getTask(task.id).status === 'failed_terminal') return;
      // 261-09/10：有阶段错误按真实 failureStage 交唯一写者 scheduler.failRetryable 落库；
      // 无阶段（意外）错误不臆造类型，以 null 表示未知（failureLabel→「未知」），
      // 不把任意异常一律标 crawl、不按 reason 字符串判别。
      scheduler.failRetryable(task, String(err?.message ?? err), err?.failureStage ?? null, activeSource);
      try {
        publishing.afterTask(task);
      } catch {
        // 失败收尾阶段推进已完成来源不得掩盖或外抛异常。
      }
    }
    if (!stale() && round.kind === 'incremental') await rescanRunner.enqueueRescan(task.artist_id);
  }

  let rescanRunner;
  function reapStaleRunning() {
    const reclaimed = scheduler.reclaimStaleRunning?.(runningTimeoutMs) ?? { tasks: [], rescans: [] };
    if (reclaimed.tasks.length || reclaimed.rescans.length) {
      runTasks.onReclaimed(reclaimed);
      rescanRunner?.onReclaimed(reclaimed);
    }
    return reclaimed;
  }

  const runTasks = createTaskDrain({
    pixivCapacity,
    siteCapacity,
    clock,
    runningTimeoutMs,
    retryBaseBackoffMs,
    retryMaxBackoffMs,
    maxAutoRetries,
    reapStaleRunning,
    waitingForPort,
    recoverGatePending,
    clearRecentlyPaired,
    repository, scheduler, accountsOf, executeTask, isImportPending, publishing, publishCrawl, publishPanel,
  });

  rescanRunner = createRescanRunner({
    repository,
    rounds,
    scheduler,
    accountsOf,
    executeTask,
    isImportPending,
    publishPanel,
    clock,
    pixivCapacity,
    siteCapacity,
    slots: runTasks.slots,
    reapStaleRunning,
    runningTimeoutMs,
  });

  return {
    executeTask,
    runTasks,
    hasPortWaiters: () => waitingForPort.size > 0,
    enqueueRescan: (artistId) => rescanRunner.enqueueRescan(artistId),
    abortForArtist: (artistId) => abortArtist({ repository, artistId }),
    onCoverReady,
  };
}
