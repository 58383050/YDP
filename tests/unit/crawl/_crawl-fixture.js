// crawl 域单测/集成共用夹具（单一实现，unit 与 integration 共用，不各抄一份）：
// 内存库跑全迁移、装配 crawl 域五个协作件。重启类集成用例自建文件库（见 rounds.test.js）。
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { createEngine } from '../../../src/server/crawl/engine.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

function crawlClock() {
  let n = 1700000000000;
  return () => (n += 1);
}

// 组装 crawl 域（不含 engine 时 pairs/fetchRecords 等可省）。
export function setupCrawl(t, { isSelected = () => true, clock = crawlClock() } = {}) {
  const db = openDatabase(':memory:');
  migrate(db);
  const repository = createCrawlRepository(db);
  // listVersions 必填注入（与生产组合根同源：platform/works/versions.js 唯一查询实现）。
  const rounds = createRounds({ repository, clock, listVersions: createVersions(db).listByWork });
  const scheduler = createScheduler({ repository, isSelected, clock });
  const gates = createGates({ repository, clock });
  const queue = createRescanQueue({ repository, clock });
  const admission = createAdmission(db);
  if (t?.after) t.after(() => db.close());
  return { db, repository, rounds, scheduler, gates, queue, admission, clock, isSelected };
}

// engine 缺省注入替身：取数/账号/被调方可逐项覆写（出网经注入链，engine 自身不出网）。
export function createTestEngine(crawl, {
  pixivCapacity,
  siteCapacity,
  runningTimeoutMs,
  retryBaseBackoffMs,
  retryMaxBackoffMs,
  maxAutoRetries,
  fetchRecords = async () => [],
  authorization = () => ({ accountUid: 'auth-1' }),
  accountsOf = () => [],
  isImportPending = () => false,
  pairs = { findRecord: () => null, cover: async () => ({ ok: true }), similarity: async () => ({ ok: true }) },
} = {}) {
  return createEngine({
    repository: crawl.repository,
    rounds: crawl.rounds,
    scheduler: crawl.scheduler,
    gates: crawl.gates,
    admission: crawl.admission,
    fetchRecords,
    authorization,
    pixivCapacity,
    siteCapacity,
    runningTimeoutMs,
    retryBaseBackoffMs,
    retryMaxBackoffMs,
    maxAutoRetries,
    accountsOf,
    pairs,
    isImportPending,
    clock: crawl.clock,
  });
}

// Y 来源记录构造（响应自带字段直转，与 recordFetcher 的记录形状一致）。
export function yRecord(pid, { contentKey = `ck-${pid}`, resolution = '800x600', originUrl } = {}) {
  return {
    source: 'Y',
    sourcePid: String(pid),
    contentKey,
    originUrl: originUrl ?? `https://yande.re/post/show/${pid}`,
    resolution,
  };
}
