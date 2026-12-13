import { createEngine } from '../crawl/engine.js';
import { createGates } from '../crawl/gates.js';
import { createVisitAdmission } from '../platform/works/metadata.js';

// 唯一 engine（B04 欠账）：恢复＝register() 后 runTasks()，进页＝提交后 enqueueRescan()，
// 结算＝runTasks 内 afterTask；pairs 属 @B06 接缝，未就位如实返回不可用。
export function createCrawlEngineWiring({
  db,
  crawlRepo,
  crawlRounds,
  crawlScheduler,
  crawlQueue,
  clock,
  onTags,
  accountRecordsOf,
  authorizationOf,
  accountsOf,
  isImportPending,
  coverProvider,
  similarity,
  publishPanel,
  publishCrawl,
}) {
  const engine = createEngine({
    repository: crawlRepo,
    rounds: crawlRounds,
    scheduler: crawlScheduler,
    gates: createGates({ repository: crawlRepo, clock }),
    admission: createVisitAdmission(db, { now: clock, onTags }),
    fetchRecords: accountRecordsOf,
    authorization: () => authorizationOf(),
    accountsOf,
    pairs: {
      cover: async ({ workId, pageKey }) => {
        const fact = await coverProvider?.coverOf({ workId, pageKey });
        return { ok: fact?.coverState === 'available', pending: fact?.coverState === 'pending' };
      },
      similarity: (ref) => coverProvider?.isConnected() ? similarity?.(ref) : null,
    },
    clock,
    isImportPending,
    publishPanel,
    publishCrawl,
  });

  // 重扫执行触发（626/631/632）：提交与启动恢复都经这里起同一 engine 的执行循环；单飞保证
  // 任一时刻只有一个循环认领队列，双击提交不会并发开轮（631 FIFO）。运行中再提交只置待跑位，
  // 由当前循环收尾后接着跑，不丢唤醒。
  const rescanRuns = (() => {
    let running = null;
    let pending = false;
    function pump() {
      if (running) {
        pending = true;
        return running;
      }
      running = engine
        .enqueueRescan()
        .catch((err) => console.error('rescan run failed', err))
        .finally(() => {
          running = null;
          if (pending) {
            pending = false;
            pump();
          }
        });
      return running;
    }
    return { pump };
  })();

  // 进页链：crawlQueue.submit 仍是唯一提交路径，提交后触发执行。
  const rescanQueue = {
    submit(artistId) {
      const result = crawlQueue.submit(artistId);
      publishPanel?.({ kind: 'crawl-status', artistId });
      rescanRuns.pump();
      return result;
    },
  };

  function onCoverReady(detail) {
    return engine.onCoverReady(detail).catch((error) => console.error('crawl cover recovery failed', error));
  }

  const runTasks = () => engine.runTasks().then(rescanRuns.pump);
  return { engine, rescanQueue, runTasks, onCoverReady };
}
