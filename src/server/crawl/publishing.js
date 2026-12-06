import { stage } from './scheduler.js';

// 画师发布与结算编排（CLOSING-27/GM-138/GM-144/GM-324—327/638；方案 §8.4 入流链）。
// 唯一权威：画师发布资格＝repository.artistScanComplete（同轮同画师存在 done，且无未完成
// 扫描的任务；中断恢复/失败回队的 queued 任务按已开始扫描阻断）。本模块只把该资格兑现为
// 候选→待发布（markScanComplete）、相似度入流（applySimilarity）与关轮（closeIfIdle）。
// 启动补发与任务收尾共用 publishArtist 一个入口，不各写一套资格判定；GM-254 管理导入
// 排队期间经 whenAllowed 单点暂停全部发布写库。
export function createPublishing({ repository, gates, rounds, isImportPending }) {
  function whenAllowed(write) {
    if (isImportPending()) return;
    write();
  }

  // 该画师已持久化扫描完成才发布；整轮再无未定任务时全体入待发布并置 settling。
  function publishArtist(roundId, artistId) {
    whenAllowed(() => {
      if (!repository.artistScanComplete(roundId, artistId)) return;
      stage('save', () => gates.markScanComplete(roundId, { artistId }));
      if (!repository.roundHasUnsettledTasks(roundId)) {
        stage('save', () => gates.markScanComplete(roundId));
      }
    });
  }

  // 入流与关轮：可结算轮统一兑现相似度回执（637/638），导入期间同样暂停。
  function settle() {
    whenAllowed(() => {
      for (const round of repository.listPublishableRounds()) {
        stage('save', () => gates.applySimilarity(round.id));
        stage('save', () => rounds.closeIfIdle(round.id));
      }
    });
  }

  // 任务收尾：该画师完成即发布（GM-138 不等同轮其他画师），随后兑现可结算轮。
  function afterTask(task) {
    publishArtist(task.round_id, task.artist_id);
    settle();
  }

  // 启动补发：上一进程已完成但未发布的画师候选，逐轮逐画师经同一资格入口兑现。
  function promoteSettledArtists() {
    for (const round of repository.listActiveRounds()) {
      for (const artistId of repository.listRoundArtistIds(round.id)) {
        publishArtist(round.id, artistId);
      }
    }
    settle();
  }

  return { afterTask, promoteSettledArtists, settle };
}
