import { stage } from './scheduler.js';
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
  accountsOf,
  pairs,
  clock,
  publishPanel,
  publishCrawl,
  isImportPending = () => false,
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

  // recordFetcher 为 P 走授权身份与端口池，为 D/Y 走各自的固定出口。
  async function fetchRecordsFor(account) {
    if (account.platform === 'P') {
      const auth = authorization();
      if (!auth) throw new Error('no_credential');
      return fetchRecords('P', account.accountUid, auth.accountUid);
    }
    return fetchRecords(account.platform, account.accountUid, undefined, { catalogTag: account.catalogTag });
  }

  // 1033/1038 单作品处理：统一准入（唯一权威）→ 候选登记（636(2) 只存候选）→
  // 确认真实尺寸（1038）→ 配对复用判定（1033）→ 逐对串行执行（封面→相似度，拿到回执才落账）。
  async function processRecord(task, record) {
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
    if (result.result === 'revisited') {
      // 637/GM-325：revisited＝不重算「已完成」的项，但必要配对尚未成功的必须继续重试。
      // 跳过与发布的唯一同口径判据＝该记录最新相似度回执（跨轮，crawl_task_event kind='pair'
      // 唯一表示）：最新回执成功才整条跳过；失败/缺失回执照常进候选/配对并落新回执。
      // 配对记录（pairs.findRecord）命中不构成跳过依据——有记录≠已成功（B05/B06 注入面语义不可预支）。
      if (repository.hasSuccessfulPairReceipt({ source: record.source, sourcePid: record.sourcePid })) return;
    }
    // 261-09/10 写盘/落库阶段（save）：候选登记（repository.recordWork）失败标注 save。
    await stage('save', () => gates.submitCandidate({
      roundId: task.round_id,
      source: record.source,
      workId: result.workId,
      artistId: task.artist_id,
    }));
    // 1038：确认作品真实尺寸（响应自带逐作品/逐页尺寸事实）并通过统一准入后，
    // 才处理封面候选与相似度配对；无任何尺寸事实的记录不进配对。
    const firstSizedPage = record.pages?.findIndex((page) => page.resolution != null) ?? -1;
    if (record.resolution == null && firstSizedPage < 0) return;
    const ref = {
      workId: result.workId,
      source: record.source,
      sourcePid: record.sourcePid,
      resolution: record.resolution,
      pageKey: firstSizedPage < 0 ? null : `p${firstSizedPage}`,
    };
    await serializePair(() => processPair(task, ref));
  }

  let pairTail = Promise.resolve();
  function serializePair(run) {
    const job = pairTail.then(run);
    pairTail = job.catch(() => {});
    return job;
  }

  async function processPair(task, ref) {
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
  }

  function onCoverReady({ workId }) {
    return serializePair(async () => {
      const pending = repository.listPairReceiptsAwaitingCover(workId);
      if (pending.length === 0) return;
      for (const { taskId, detail } of pending) {
        const { workId, source, sourcePid, resolution, pageKey } = detail;
        await processPair(repository.getTask(taskId), { workId, source, sourcePid, resolution, pageKey });
      }
      settlePublishing();
    });
  }

  // 单任务执行。进度游标 {account, record} 先行持久化再步进（621/D019-3）：
  // 异常中断与插队让位都从合法持久化进度恢复，不重抓已完成作品、不重算已完成相似度。
  async function executeTask(task, rescanId) {
    const round = repository.getRound(task.round_id);
    const accounts = accountsOf(task.artist_id);
    const progress = task.progress_json ? JSON.parse(task.progress_json) : { account: 0, record: 0 };
    try {
      // 轮次置 running 是确定落库写点，纳入唯一 try 并标 save（R5-B01）。
      if (round && round.status === 'open') await stage('save', () => repository.setRoundStatus(round.id, 'running'));
      for (let a = progress.account; a < accounts.length; a += 1) {
        // 719：移除画师时由 abortForArtist 落 failed_terminal，循环须在下一观测点退出。
        if (repository.getTask(task.id).status === 'failed_terminal') return;
        const start = a === progress.account ? progress.record : 0;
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
        const records = await stage('crawl', () => fetchRecordsFor(accounts[a]));
        await stage('save', () => {
          repository.appendTaskEvent({
            taskId: task.id, ts: clock(), kind: 'source_fetched', detail: { source: accounts[a].platform },
          });
          for (const record of records) {
            if (record.onlineValidDetail !== undefined) repository.appendTaskEvent({
              taskId: task.id, ts: clock(), kind: 'p_valid_detail',
              detail: { sourcePid: record.onlineValidDetail ? record.sourcePid : null },
            });
          }
        });
        for (let r = start; r < records.length; r += 1) {
          // D019-3 插队点＝作品步进边界：先持久化进度，再问调度器是否让位；
          // 让位时当前进行中作品已抓完（上一轮步进已推进游标），本作品待接续后重跑。
          await stage('save', () => repository.updateTask(task.id, { progressJson: JSON.stringify({ account: a, record: r }) }));
          const current = repository.getTask(task.id);
          if (current.status === 'failed_terminal') return;
          if (scheduler.atBoundary(current)) return;
          await processRecord(task, records[r]);
          await stage('save', () => repository.updateTask(task.id, { progressJson: JSON.stringify({ account: a, record: r + 1 }) }));
        }
      }
      // R5-B01：complete（任务置 done）与 afterTask（发布/结算/关轮）同属确定落库写点，
      // 纳入唯一 try；complete 整体标 save，afterTask 逐处核后仅把函数体内真实写各自标 save，
      // 不整体包裹其查询决策（保留无阶段意外 → null／「未知」）。
      // 719：收尾写 done 前复核真实状态；已被终止的任务不得被完成写回 done。
      const finished = await stage('save', () => repository.transaction(() => {
        if (repository.getTask(task.id).status === 'failed_terminal') return false;
        scheduler.complete(task.id);
        if (rescanId != null) repository.updateRescan(rescanId, { status: 'done' });
        return true;
      }));
      if (!finished) return;
      afterTask(task);
    } catch (err) {
      // 615：单画师失败不卡其余画师——本任务置失败可重试，控制权交还调度 drain；
      // 且任何异常都不得逃出本函数（runTasks / enqueueRescan 的调用方正常返回）。
      // 719：已被终止（移除画师）的任务不得被失败写点复活为可重试或重排。
      if (repository.getTask(task.id).status === 'failed_terminal') return;
      // 261-09/10：有阶段错误按真实 failureStage 交唯一写者 scheduler.failRetryable 落库；
      // 无阶段（意外）错误不臆造类型，以 null 表示未知（failureLabel→「未知」），
      // 不把任意异常一律标 crawl、不按 reason 字符串判别。
      scheduler.failRetryable(task, String(err?.message ?? err), err?.failureStage ?? null);
      return;
    }
  }

  // 任务收尾：该轮再无未定任务（进行中/排队/让位/可重试都不存在）→ 扫描完毕 → 统一入待发布集合；
  // 发布判定（636/637 唯一权威）对所有 settling 轮统一执行——跨轮最新回执与复用判定同口径，
  // 他轮重试成功（GM-325）也要在本轮发布判定中兑现旧轮残留（不能只跳过不兑现）；
  // 轮次空闲即关闭（638 残留不关闭）。
  // R5-B01：函数体含两处「取数」查询（roundHasUnsettledTasks / listRoundsByStatus），
  // 非通体写操作，故不整体 stage 包裹——查询失败仍按无阶段意外落 null／「未知」。
  // 只对三个确定写调用各自 stage('save')：发布集合(markScanComplete)、入流(applySimilarity)、
  // 结算/快照/关轮(closeIfIdle)。写点失败经同一 try 交唯一写者 failRetryable 落 save。
  function afterTask(task) {
    if (!repository.roundHasUnsettledTasks(task.round_id)) {
      stage('save', () => gates.markScanComplete(task.round_id));
    }
    settlePublishing();
  }

  function settlePublishing() {
    for (const round of repository.listRoundsByStatus('settling')) {
      stage('save', () => gates.applySimilarity(round.id));
      stage('save', () => rounds.closeIfIdle(round.id));
    }
  }

  // 任务调度 drain：按三档逐个取任务执行。让位（yielding）任务由 claimNext 直接参与优先级
  // 选择（档位升序、同档 id 序）：高档结束后下一次认领即接续让位任务，先于更低档排队任务
  // （D019-3「高档结束后立即接续」，同一调用内完成，不等下一次外部触发）；
  // 失败任务独立自动重试一次（615——每次 drain 触发重试一次，持续失败随后续触发继续重试）。
  let taskDrain;
  let requested = false;
  function runTasks() {
    requested = true;
    taskDrain ??= Promise.resolve().then(async () => {
      try {
        do {
          requested = false;
          await drainTasks();
        } while (requested);
      } finally {
        taskDrain = undefined;
      }
    });
    return taskDrain;
  }

  async function drainTasks({ retryPass = false } = {}) {
    for (;;) {
      if (isImportPending()) return;
      const task = scheduler.claimNext();
      if (!task) break;
      await executeTask(task);
      const detail = { kind: 'crawl-status', artistId: task.artist_id };
      publishCrawl?.(detail);
      publishPanel?.(detail);
    }
    const retry = repository
      .listTasksByStatus(['failed_retryable'])
      .map((t) => repository.updateTask(t.id, { status: 'queued' }))[0];
    if (retry && !retryPass) await drainTasks({ retryPass: true });
  }

  // 重扫队列执行编排（626/631/632/633）：增量进行中不启动（626）；FIFO 逐项认领执行（631）；
  // 单项失败置 failed_retryable 继续后续项（632 不阻塞）；队列耗尽后失败项独立自动重试一次。
  async function enqueueRescan({ retryPass = false } = {}) {
    for (;;) {
      if (isImportPending()) return;
      if (repository.countActiveIncrementalTasks() > 0) return; // 626：等常规增量完成
      const entry = repository.claimNextRescan();
      if (!entry) break;
      await executeRescanEntry(entry);
      publishPanel?.({ kind: 'crawl-status', artistId: entry.artist_id });
    }
    const retry = repository.promoteFailedRescan();
    if (retry && !retryPass) await enqueueRescan({ retryPass: true });
  }

  async function executeRescanEntry(entry) {
    // 632 entry 级失败隔离：executeTask(task) 及其结算后续整体包进本 try——任一 entry
    // 抛错都不逃逸、不残留 running、循环继续下一条（二审 r3 B01 的破坏点已恢复）。
    // 失败事件已由 executeTask 经唯一写者 scheduler.failRetryable 按真实阶段落账，本处
    // 只结清队列态、不重复落账（同一失败不写两条事件，守最高要求 3/5 的单一表示）。
    let task = null;
    try {
      const round = rounds.openRescanRound();
      repository.recordRescanExecution(entry.id, round.id);
      task = scheduler.ensureTask({ roundId: round.id, artistId: entry.artist_id, scope: 'full_history' }).task;
      // 630：executeTask 已按真实失败阶段把任务落为 failed_retryable 并返回（不抛出），
      // 此处只按任务真实状态结算 rescan，不虚报队列完成；日志落账共用存储随 M2 接线。
      const running = repository.updateTask(task.id, { status: 'running' });
      publishPanel?.({ kind: 'crawl-status', artistId: task.artist_id });
      await executeTask(running, entry.id);
      const settled = repository.getTask(task.id);
      // 成功已与任务一起结清。719 的终止也已结清队列项。
      if (settled.status !== 'done' && settled.status !== 'failed_terminal') {
        repository.updateRescan(entry.id, { status: 'failed_retryable' });
      }
    } catch {
      // 仅编排/结算层的意外异常会到这里：任务失败事件已由 executeTask 落账，此处只把
      // entry 从 running 结清为 failed_retryable，异常不外抛，enqueueRescan 继续下一条。
      if (task && repository.getTask(task.id).status === 'failed_terminal') return;
      repository.updateRescan(entry.id, { status: 'failed_retryable' });
    }
  }

  // 719（GM-088）：移除画师时终止该画师未完成抓取与重扫排队；范围只限该画师，已完成不动。
  // 只经仓储既有导出（listTasksByStatus/updateTask/listRescanByStatus/updateRescan）落库，
  // 不新增第二条写路径——635 负向断言要求 crawl 仓储不提供排除/跳过类写面。
  const UNFINISHED_TASK_STATES = ['queued', 'running', 'yielding', 'failed_retryable'];
  const UNFINISHED_RESCAN_STATES = ['queued', 'running', 'failed_retryable'];

  function abortForArtist(artistId) {
    let abortedTasks = 0;
    for (const task of repository.listTasksByStatus(UNFINISHED_TASK_STATES)) {
      if (task.artist_id !== artistId) continue;
      repository.updateTask(task.id, { status: 'failed_terminal' });
      abortedTasks += 1;
    }
    let abortedRescans = 0;
    for (const entry of repository.listRescanByStatus(UNFINISHED_RESCAN_STATES)) {
      if (entry.artist_id !== artistId) continue;
      repository.updateRescan(entry.id, { status: 'done' });
      abortedRescans += 1;
    }
    return { abortedTasks, abortedRescans };
  }

  return { executeTask, runTasks, enqueueRescan, abortForArtist, onCoverReady };
}
