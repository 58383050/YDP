import { stage } from './scheduler.js';
import { progressFactKey } from './source-progress.js';

// 画师发布与结算编排（CLOSING-27/GM-138/GM-144/GM-324—327/638；方案 §8.4 入流链）。
// 唯一权威：画师全量发布资格＝repository.artistScanComplete；多来源增量轮单来源失败时，
// 已全部遍历完成且无进行中扫描的同画师其他来源可按来源推进 candidate→gate_pending，
// 手动全量重扫（full-rescan/mixed）与活动扫描仍严格等待整画师完成。
// 启动补发与任务收尾共用 publishArtist 一个入口，不各写一套资格判定；GM-254 管理导入
// 排队期间经 whenAllowed 单点暂停全部发布写库。
export function createPublishing({ repository, gates, rounds, isImportPending, accountsOf }) {
  function whenAllowed(write) {
    if (isImportPending()) return;
    write();
  }

  function completedSourcesForArtist(roundId, artistId) {
    const round = repository.getRound(roundId);
    if (!round || round.kind !== 'incremental') return [];
    if (typeof repository.listTasksForArtistInRound !== 'function') return [];
    const tasks = repository.listTasksForArtistInRound(roundId, artistId);
    if (!tasks.length) return [];
    if (tasks.some((task) => task.status === 'running' || task.status === 'yielding')) return [];
    const parsed = tasks.map((task) => ({
      task,
      progress: task.progress_json ? JSON.parse(task.progress_json) : null,
    }));
    // 兼容无 facts 的旧游标中断恢复任务（如 1098 中断恢复）：未完成前整画师继续保持候选。
    if (parsed.some(({ task, progress }) => (
      (task.status === 'queued' || task.status === 'failed_retryable')
      && progress != null
      && (!progress.facts || typeof progress.facts !== 'object')
    ))) return [];
    const candidateSources = new Set(
      repository.listWorksByState(roundId, ['candidate'], artistId).map((work) => work.source),
    );
    if (!candidateSources.size) return [];
    const accounts = (accountsOf?.(artistId) ?? []).filter((account) => account.status !== 'archived');
    const ready = [];
    for (const source of candidateSources) {
      const uids = new Set(accounts.filter((a) => a.platform === source).map((a) => String(a.accountUid)));
      const prefix = `${source}:`;
      for (const { progress } of parsed) {
        for (const key of Object.keys(progress?.facts ?? {})) {
          if (key.startsWith(prefix)) uids.add(key.slice(prefix.length));
        }
      }
      if (!uids.size) continue;
      let allComplete = true;
      for (const uid of uids) {
        const key = progressFactKey(source, uid);
        let everExhaustedOk = false;
        let latestOutcome = null;
        let hasQueuedIncomplete = false;
        for (const { task, progress } of parsed) {
          const fact = progress?.facts?.[key];
          if (!fact) continue;
          if (fact.exhausted === true && fact.incomplete !== true && fact.outcome === 'ok') everExhaustedOk = true;
          latestOutcome = fact.outcome;
          if (task.status === 'queued' && fact.exhausted !== true) hasQueuedIncomplete = true;
        }
        if (!everExhaustedOk || latestOutcome !== 'ok' || hasQueuedIncomplete) {
          allComplete = false;
          break;
        }
      }
      if (allComplete) ready.push(source);
    }
    return ready;
  }

  // 该画师已持久化扫描完成才发布；整轮再无未定任务时全体入待发布并置 settling。
  function publishArtist(roundId, artistId) {
    whenAllowed(() => {
      if (repository.artistScanComplete(roundId, artistId)) {
        stage('save', () => gates.markScanComplete(roundId, { artistId }));
        if (!repository.roundHasUnsettledTasks(roundId)) {
          stage('save', () => gates.markScanComplete(roundId));
        }
        return;
      }
      const sources = completedSourcesForArtist(roundId, artistId);
      if (sources.length) {
        stage('save', () => gates.markScanComplete(roundId, { artistId, sources }));
      }
    });
  }

  // 入流与关轮：可结算轮统一兑现相似度回执（637/638），导入期间同样暂停。
  function settle({ workIds = null, artistIds = null } = {}) {
    whenAllowed(() => {
      const settleContext = {};
      if (workIds && typeof repository.listPublishableRoundsForWorks === 'function') {
        const byRound = new Map();
        for (const row of repository.listPublishableRoundsForWorks(workIds)) {
          if (!byRound.has(row.id)) byRound.set(row.id, []);
          byRound.get(row.id).push(row.artist_id);
        }
        for (const [roundId, roundArtists] of byRound) {
          stage('save', () => gates.applySimilarity(roundId, settleContext, { artistIds: roundArtists }));
          stage('save', () => rounds.closeIfIdle(roundId));
        }
        return;
      }
      const scope = artistIds ? { artistIds } : undefined;
      for (const round of repository.listPublishableRounds()) {
        stage('save', () => gates.applySimilarity(round.id, settleContext, scope));
        stage('save', () => rounds.closeIfIdle(round.id));
      }
    });
  }

  // 任务收尾：该画师完成即发布（GM-138 不等同轮其他画师），随后兑现该画师可结算轮。
  function afterTask(task) {
    publishArtist(task.round_id, task.artist_id);
    settle({ artistIds: [task.artist_id] });
  }

  // 启动补发：上一进程已完成但未发布的画师候选，逐轮逐画师经同一资格入口兑现。
  function promoteSettledArtists() {
    for (const { id, artist_id } of repository.listActiveRounds()) {
      publishArtist(id, artist_id);
    }
    settle();
  }

  return { afterTask, promoteSettledArtists, settle };
}
