import { createEngine } from '../crawl/engine.js';
import { createGates } from '../crawl/gates.js';
import { createAdmission } from '../platform/works/admission.js';

// 唯一 engine（B04 欠账）：恢复＝register() 后 runTasks()，进页＝提交后 enqueueRescan()，
// 结算＝runTasks 内 afterTask；pairs 属 @B06 接缝，未就位如实返回不可用。
export function createCrawlEngineWiring({
  db,
  crawlRepo,
  crawlRounds,
  crawlScheduler,
  crawlQueue,
  clock,
  accountRecordsOf,
  authorizationOf,
  accountsOf,
  isImportPending,
}) {
  const engine = createEngine({
    repository: crawlRepo,
    rounds: crawlRounds,
    scheduler: crawlScheduler,
    gates: createGates({ repository: crawlRepo, clock }),
    admission: createAdmission(db),
    fetchRecords: (platform, accountUid, authUid) => accountRecordsOf(platform, accountUid, authUid),
    authorization: () => authorizationOf(),
    accountsOf: (artistId) => accountsOf(artistId),
    pairs: {
      cover: async () => ({ ok: false, reason: 'cover_provider_pending' }),
      similarity: async () => ({ ok: false, reason: 'cover_provider_pending' }),
    },
    clock,
    isImportPending,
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
      rescanRuns.pump();
      return result;
    },
  };

  return { engine, rescanQueue, pump: rescanRuns.pump };
}
