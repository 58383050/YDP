// 执行编排（seq 615/621/626/632/1032/1033/1038 落点 E；方案 §8.2/§8.3）。
// 职责：任务执行循环（取数→统一准入→候选→逐对配对→进度持久化）、任务调度 drain、
// 重扫队列执行编排（626 等增量、631 FIFO、632 独立重试）。本文件不发起任何网络请求、
// 不开 socket：出网只经注入的取数链（platform/works/backfill recordFetcher → 平台适配器 →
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
}) {
  // P 走授权身份＋池链（recordFetcher 内部，1032 tier:'background'）；D/Y 直连取数（池为 Pixiv 专属）。
  async function fetchRecordsFor(account) {
    if (account.platform === 'P') {
      const auth = authorization();
      if (!auth) throw new Error('no_credential');
      return fetchRecords('P', account.accountUid, auth.accountUid);
    }
    return fetchRecords(account.platform, account.accountUid);
  }

  // 1033/1038 单作品处理：统一准入（唯一权威）→ 候选登记（636(2) 只存候选）→
  // 确认真实尺寸（1038）→ 配对复用判定（1033）→ 逐对串行执行（封面→相似度，拿到回执才落账）。
  async function processRecord(task, record) {
    const result = admission.admitSourceRecord(record, { now: clock() });
    if (result.result === 'revisited') {
      // 637/GM-325：revisited＝不重算「已完成」的项，但必要配对尚未成功的必须继续重试。
      // 跳过与发布的唯一同口径判据＝该记录最新相似度回执（跨轮，crawl_task_event kind='pair'
      // 唯一表示）：最新回执成功才整条跳过；失败/缺失回执照常进候选/配对并落新回执。
      // 配对记录（pairs.findRecord）命中不构成跳过依据——有记录≠已成功（B05/B06 注入面语义不可预支）。
      if (repository.hasSuccessfulPairReceipt({ source: record.source, sourcePid: record.sourcePid })) return;
    }
    gates.submitCandidate({
      roundId: task.round_id,
      source: record.source,
      workId: result.workId,
      artistId: task.artist_id,
    });
    // 1038：确认作品真实尺寸（响应自带逐作品/逐页尺寸事实）并通过统一准入后，
    // 才处理封面候选与相似度配对；无任何尺寸事实的记录不进配对。
    const sizeConfirmed = record.resolution != null || (record.pages ?? []).some((p) => p.resolution != null);
    if (!sizeConfirmed) return;
    const ref = {
      workId: result.workId,
      source: record.source,
      sourcePid: record.sourcePid,
      resolution: record.resolution,
    };
    const coverReceipt = await pairs.cover(ref);
    const similarityReceipt = await pairs.similarity(ref);
    // 1033 回执落账（§10.4「编排与回执落账」）：crawl_task_event kind='pair'，
    // 相似度回执是 636 入流门槛的唯一输入（gates 经 repository.listLatestPairReceipts 消费，
    // 与本文件复用判定同口径：跨轮最新一条）。
    repository.appendTaskEvent({
      taskId: task.id,
      ts: clock(),
      kind: 'pair',
      detail: {
        workId: result.workId,
        source: record.source,
        sourcePid: record.sourcePid,
        coverOk: Boolean(coverReceipt?.ok),
        similarityOk: Boolean(similarityReceipt?.ok),
      },
    });
  }

  // 单任务执行。进度游标 {account, record} 先行持久化再步进（621/D019-3）：
  // 异常中断与插队让位都从合法持久化进度恢复，不重抓已完成作品、不重算已完成相似度。
  async function executeTask(task) {
    const round = repository.getRound(task.round_id);
    if (round && round.status === 'open') repository.setRoundStatus(round.id, 'running');
    const accounts = accountsOf(task.artist_id);
    const progress = task.progress_json ? JSON.parse(task.progress_json) : { account: 0, record: 0 };
    for (let a = progress.account; a < accounts.length; a += 1) {
      const start = a === progress.account ? progress.record : 0;
      let records;
      try {
        records = await fetchRecordsFor(accounts[a]);
      } catch (err) {
        // 615：单画师失败不卡其余画师——本任务置失败可重试，控制权交还调度 drain。
        scheduler.failRetryable(task, String(err?.message ?? err));
        return;
      }
      for (let r = start; r < records.length; r += 1) {
        // D019-3 插队点＝作品步进边界：先持久化进度，再问调度器是否让位；
        // 让位时当前进行中作品已抓完（上一轮步进已推进游标），本作品待接续后重跑。
        repository.updateTask(task.id, { progressJson: JSON.stringify({ account: a, record: r }) });
        if (scheduler.atBoundary(repository.getTask(task.id))) return;
        await processRecord(task, records[r]);
        repository.updateTask(task.id, { progressJson: JSON.stringify({ account: a, record: r + 1 }) });
      }
    }
    scheduler.complete(task.id);
    afterTask(task);
  }

  // 任务收尾：该轮再无未定任务（进行中/排队/让位/可重试都不存在）→ 扫描完毕 → 统一入待发布集合；
  // 发布判定（636/637 唯一权威）对所有 settling 轮统一执行——跨轮最新回执与复用判定同口径，
  // 他轮重试成功（GM-325）也要在本轮发布判定中兑现旧轮残留（不能只跳过不兑现）；
  // 轮次空闲即关闭（638 残留不关闭）。
  function afterTask(task) {
    if (!repository.roundHasUnsettledTasks(task.round_id)) gates.markScanComplete(task.round_id);
    for (const round of repository.listRoundsByStatus('settling')) {
      gates.applySimilarity(round.id);
      rounds.closeIfIdle(round.id);
    }
  }

  // 任务调度 drain：按三档逐个取任务执行。让位（yielding）任务由 claimNext 直接参与优先级
  // 选择（档位升序、同档 id 序）：高档结束后下一次认领即接续让位任务，先于更低档排队任务
  // （D019-3「高档结束后立即接续」，同一调用内完成，不等下一次外部触发）；
  // 失败任务独立自动重试一次（615——每次 drain 触发重试一次，持续失败随后续触发继续重试）。
  async function runTasks({ retryPass = false } = {}) {
    for (;;) {
      const task = scheduler.claimNext();
      if (!task) break;
      await executeTask(task);
    }
    const retry = repository
      .listTasksByStatus(['failed_retryable'])
      .map((t) => repository.updateTask(t.id, { status: 'queued' }))[0];
    if (retry && !retryPass) await runTasks({ retryPass: true });
  }

  // 重扫队列执行编排（626/631/632/633）：增量进行中不启动（626）；FIFO 逐项认领执行（631）；
  // 单项失败置 failed_retryable 继续后续项（632 不阻塞）；队列耗尽后失败项独立自动重试一次。
  async function enqueueRescan({ retryPass = false } = {}) {
    for (;;) {
      if (repository.countActiveIncrementalTasks() > 0) return; // 626：等常规增量完成
      const entry = repository.claimNextRescan();
      if (!entry) break;
      await executeRescanEntry(entry);
    }
    const retry = repository.promoteFailedRescan();
    if (retry && !retryPass) await enqueueRescan({ retryPass: true });
  }

  async function executeRescanEntry(entry) {
    const round = rounds.openRescanRound();
    const { task } = scheduler.ensureTask({ roundId: round.id, artistId: entry.artist_id, scope: 'full_history' });
    try {
      await executeTask(task);
      // 630：画师任务状态正常结束才置 done（取数失败已被 executeTask 内部落为失败可重试，
      // 此处按任务真实状态结算，不虚报队列完成）；日志落账共用存储随 M2（logs/journal.js）接线。
      const settled = repository.getTask(task.id);
      repository.updateRescan(entry.id, { status: settled.status === 'done' ? 'done' : 'failed_retryable' });
    } catch (err) {
      scheduler.failRetryable(repository.getTask(task.id), String(err?.message ?? err));
      repository.updateRescan(entry.id, { status: 'failed_retryable' });
    }
  }

  return { executeTask, runTasks, enqueueRescan };
}
