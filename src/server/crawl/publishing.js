import { setImmediate as yieldTurn } from 'node:timers/promises';
import { stage } from './scheduler.js';
import { progressFactKey } from './source-progress.js';

// 画师发布与结算编排（CLOSING-27/GM-138/GM-144/GM-324—327/638；方案 §8.4 入流链）。
// 唯一权威：画师全量发布资格＝repository.artistScanComplete；多来源增量轮单来源失败时，
// 已全部遍历完成且无进行中扫描的同画师其他来源可按来源推进 candidate→gate_pending，
// 手动全量重扫（full-rescan/mixed）与活动扫描仍严格等待整画师完成。
// 启动补发与任务收尾共用 publishArtist 一个入口，不各写一套资格判定；GM-254 管理导入
// 排队期间经 whenAllowed 单点暂停全部发布写库。
export function createPublishing({ repository, gates, rounds, isImportPending, accountsOf, prioritizeArtists }) {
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
        const scope = repository.roundHasUnsettledTasks(roundId) ? { artistId } : undefined;
        stage('save', () => gates.markScanComplete(roundId, scope));
        return;
      }
      const sources = completedSourcesForArtist(roundId, artistId);
      if (sources.length) {
        stage('save', () => gates.markScanComplete(roundId, { artistId, sources }));
      }
    });
  }

  function settleArtist(roundId, artistId) {
    stage('save', () => gates.applySimilarity(roundId, artistId));
    stage('save', () => rounds.closeIfIdle(roundId));
  }

  // 637/638 回执跨轮兑现，但仅访问相关作品所属画师。
  function settle({ workIds }) {
    whenAllowed(() => {
      for (const row of repository.listPublishableRoundsForWorks(workIds)) {
        settleArtist(row.id, row.artist_id);
      }
    });
  }

  function afterTask(task) {
    if (isImportPending()) return;
    publishArtist(task.round_id, task.artist_id);
    const ids = new Set([task.round_id]);
    for (const row of repository.listPublishableRounds(task.artist_id)) ids.add(row.id);
    for (const id of ids) settleArtist(id, task.artist_id);
  }

  // 启动恢复在画师边界释放事件循环，禁止跨 await 保持写锁。
  async function promoteSettledArtists() {
    const active = repository.listActiveRounds({ recovery: true });
    const ordered = prioritizeArtists ? prioritizeArtists(active, row => row.artist_id) : active;
    for (const { id, artist_id } of ordered) {
      if (isImportPending()) return;
      publishArtist(id, artist_id);
      settleArtist(id, artist_id);
      await yieldTurn();
    }
    for (const { id } of repository.listPublishableRounds()) {
      if (isImportPending()) return;
      stage('save', () => rounds.closeIfIdle(id));
      await yieldTurn();
    }
  }

  return { afterTask, promoteSettledArtists, settle };
}
