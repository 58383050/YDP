// B05 M5 相似域组合装配（§2.1 F-13 单向构造）：coverProvider／comparator 就位才构造相似域；
// 未就位不构造 runner／admission，不写伪事实（§2.4 唯一门）。DPY 域装配归 wiring/dpy.js。
// 对外只交出两个生产消费面：read（HTTP／瀑布流视图读）与 drive（进页／结算／恢复三处驱动）。
// runner／admission／executor 是域内构造物，无生产读取方，不外露（最高要求 4）。

import path from 'node:path';
import { enqueueWrite } from '../db.js';
import { createSimilarityStores } from '../similarity/repository.js';
import { createPairExecutor } from '../similarity/executor.js';
import { createSimilarityAdmission } from '../similarity/admission.js';
import { createSimilarityRunner } from '../similarity/runner.js';
import { createSimilarityDrive } from '../similarity/drive.js';
import { attachFingerprintStore, detachFingerprintStore, fingerprintOf, metricsOfPair, metricsOfBatch, metricsOfFingerprintsBatch, comparePair } from '../similarity/comparator.js';
import { createFingerprintStore } from '../similarity/fingerprint-store.js';
import { createStrongDedupReconciler } from '../similarity/dedup-reconciler.js';
import { createContentKeyBackfill } from '../platform/works/content-key-backfill.js';
import { createHistoricalDedupBackfill } from '../similarity/dedup-backfill.js';

export function createSimilarityDomain({
  db,
  crawlRepo,
  waterfallFoundation,
  identityRepo,
  coverProvider,
  publish,
  clock,
  isImportPending,
  registerImportActivity,
}) {
  // 三店各自只回答一个问题（轮／簇／页对），跨店原子提交只在 commit.js。
  // 组合根按消费方分别注入：executor 只拿页对店，read 只拿轮＋簇读面，runner 拿推进所需面。
  const stores = createSimilarityStores(db, { clock });
  const listSelection = () => identityRepo.listSelection();
  // 相似域对外读面：HTTP 与瀑布流视图只认这里的函数，不拿域包裹对象去猜仓库方法。
  const read = stores.ports.read;
  // 封面供货（字节／优先级）归 @B06：未就位不构造执行链，驱动随之空转（不写伪事实）。
  // 两条分支只在 runner 是否存在分叉，出口由同一处组装（最高要求 5：单一表示）。
  let runner = null;
  let admit;
  let invalidateCover = null;
  let dedupBackfill = null;
  if (coverProvider) {
    const dbFile = typeof db?.location === 'function' ? db.location() : null;
    if (dbFile && dbFile !== ':memory:') {
      try {
        const fpStore = createFingerprintStore(path.join(path.dirname(dbFile), 'fingerprints.db'));
        attachFingerprintStore(fpStore);
        if (typeof db.close === 'function') {
          const origClose = db.close.bind(db);
          db.close = (...args) => {
            detachFingerprintStore(fpStore);
            return origClose(...args);
          };
        }
      } catch (err) {
        console.warn('fingerprint store unavailable, falling back to memory cache:', err?.message ?? err);
      }
    }
    const reconciler = createStrongDedupReconciler({
      db,
      dedupStore: stores.dedup,
      factsOf: coverProvider.factsOf,
    });
    dedupBackfill = createHistoricalDedupBackfill({
      db,
      dedupStore: stores.dedup,
      reconciler,
      contentKeyBackfill: createContentKeyBackfill(db, { clock, dedupStore: stores.dedup }),
      listSelection,
      factsOf: coverProvider.factsOf,
      isCoverConnected: coverProvider.isConnected,
      isPaused: isImportPending,
      clock,
    });
    const executor = createPairExecutor({
      repository: stores.ports.executor,
      metricsOfPair,
      metricsOfBatch,
      fingerprintOf,
      metricsOfFingerprintsBatch,
      comparePair,
      factsOf: coverProvider.factsOf,
      onMatch: (fact, covers) => reconciler.verifyPair(fact, covers, { artistId: fact.artistId }),
      // 问题：相似度批量落库原绕过主库写队列导致与 WAL 检查点/抓取写抢锁卡主线程；统一接入 enqueueWrite 批量提交。
      enqueueWrite: (fn) => enqueueWrite(db, fn),
    });
    const admission = createSimilarityAdmission({
      listSelection,
      executor,
      // 候选识别走已准入公开读面（瀑布流页身份模块导出）；作品归属直接取抓取域归属读面
      // （不经瀑布流转发）；封面字节与优先级仍归 @B06 供货。
      admittedPagesOf: waterfallFoundation.repository.admittedPagesOf,
      scanAdmittedPages: waterfallFoundation.repository.scanAdmittedPages,
      artistOf: crawlRepo.artistOfWork,
      coverOf: coverProvider.coverOf,
    });
    admit = admission.similarity;
    invalidateCover = admission.invalidateCover;
    // 问题：已被更新抓取轮取代且无 queued/running/yielding 在途任务的旧抓取轮，会因残留永不重试的 failed_retryable 或旧待发布行永远不结算，导致历史相似轮长期滞留 running；
    // 若该画师最新任务轮已推进到 crawlRoundId 之后且该旧轮已无在途任务，视旧轮已结算收口。
    const roundSettledOf = ({ artistId, crawlRoundId }) => {
      if (crawlRoundId == null) return true;
      const latestRoundId = crawlRepo.latestTaskRoundForArtist?.(artistId);
      if (
        latestRoundId != null &&
        crawlRoundId < latestRoundId &&
        typeof crawlRepo.countActiveTasksForArtist === 'function' &&
        crawlRepo.countActiveTasksForArtist(crawlRoundId, artistId) === 0
      ) {
        return true;
      }
      return (
        crawlRepo.countUnsettledTasksForArtist(crawlRoundId, artistId) === 0 &&
        crawlRepo.countPendingWorksForArtist(crawlRoundId, artistId) === 0 &&
        !crawlRepo.hasUnsettledRescanForArtistRound(artistId, crawlRoundId)
      );
    };
    runner = createSimilarityRunner({
      // 推进一轮所需面：轮次状态与页集、页对事实读、簇写入与联合提交；不含任何别的问题。
      repository: stores.ports.runner,
      executor,
      publish,
      cardsOf: waterfallFoundation.repository.cardsOf,
      admittedPagesOf: waterfallFoundation.repository.admittedPagesOf,
      // 轮级判定＝可见全流（当前勾选∪本轮画师）在持久偏好模式下是否重排
      // （唯一事实；前端只透传，不自行比较可见序）。
      orderOf: waterfallFoundation.orderProjection.orderKeys,
      // 名单读面与 760/761 同源：完成判定的投影范围取当前勾选，不另立第二份名单。
      visibleArtistIdsOf: listSelection,
      relatedRoundOf: (artistId) => crawlRepo.latestTaskRoundForArtist(artistId),
      roundSettledOf,
      warmAdmitted: admission.warmAdmitted,
      reconcileStrongDuplicates: reconciler.reconcileArtist,
      dedupLinksOf: read.listDedupLinks,
      isImportPending,
    });
    // @state-holder similarity-run-pending-coalesce — deduplicates burst pair-completed wakes per artist in the same turn.
    const pendingArtists = new Set();
    executor.subscribePairCompleted((event) => {
      if (pendingArtists.has(event.artistId)) return;
      pendingArtists.add(event.artistId);
      queueMicrotask(() => {
        pendingArtists.delete(event.artistId);
        runner.runPending({ artistId: event.artistId }).catch(() => {});
      });
    });
  }
  const drive = createSimilarityDrive({ runner, listSelection, isImportPending });
  if (runner) registerImportActivity?.({ busyCount: runner.busyCount, resume: drive.resume });
  return { read, drive: { ...drive, admit, invalidateCover, runDedupBackfill: (options) => dedupBackfill?.run(options) } };
}
