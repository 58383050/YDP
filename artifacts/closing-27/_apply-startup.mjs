// CLOSING-27：在真实库的一致性副本上执行启动补发唯一代码路径
// （engine.runTasks → promoteSettledArtists → gates.markScanComplete/applySimilarity）。
import { DatabaseSync } from 'node:sqlite';
import { createCrawlRepository } from '../../src/server/crawl/repository.js';
import { createGates } from '../../src/server/crawl/gates.js';
import { createRounds } from '../../src/server/crawl/rounds.js';
import { createEngine } from '../../src/server/crawl/engine.js';

const dbFile = process.argv[2] ?? 'artifacts/closing-27/dbcopy2/r275.db';
const db = new DatabaseSync(dbFile);
const clock = () => Date.now();
const repository = createCrawlRepository(db);
const gates = createGates({ repository, clock });
const rounds = createRounds({ repository, clock, listVersions: () => [] });
const engine = createEngine({
  repository,
  rounds,
  gates,
  scheduler: { claimNext: () => null, failRetryable: () => {} },
  clock,
  isImportPending: () => false,
  admission: {},
  fetchRecords: async () => [],
  authorization: () => null,
  accountsOf: () => [],
  pairs: {},
});

await engine.runTasks();
db.close();
console.log('startup sweep executed');
