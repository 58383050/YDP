import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createCrawlStartup } from '../../../src/server/crawl/startup.js';
import { createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';

function assemble(db) {
  let tick = 1700000000000;
  const clock = () => (tick += 1);
  const repository = createCrawlRepository(db);
  const rounds = createRounds({
    repository,
    clock,
    listVersions: createVersions(db).listByWork,
  });
  const scheduler = createScheduler({ repository, isSelected: () => true, clock });
  const gates = createGates({ repository, clock });
  const queue = createRescanQueue({ repository, clock });
  const identity = createIdentityRepository(db);
  const startup = createCrawlStartup({
    rounds,
    identityRepo: identity,
    scheduler,
    queue,
    publish: () => {},
    wake: () => {},
  });
  return {
    identity,
    startup,
    crawl: { db, repository, rounds, scheduler, gates, queue, admission: createAdmission(db), clock },
  };
}

test('617 首次全量部分未完成，重启后重试并只在成功时写完成位', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-617-restart-'));
  const dbPath = path.join(dir, 'test.db');
  let db = openDatabase(dbPath);
  migrate(db);
  t.after(() => {
    try { db.close(); } catch {}
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  let env = assemble(db);
  const artistId = registerArtist(env.identity, { selected: true });
  writeBinding(env.identity, {
    artistId, platform: 'Y', accountUid: '505', displayName: '分段完成画师', origin: 'manual',
  });
  await env.startup.register(Promise.resolve());
  const firstTask = env.crawl.repository
    .listTasksByStatus(['queued', 'running', 'yielding'], { excludeRescans: true })[0];
  assert.equal(firstTask.scope, 'full_history');

  const firstEngine = createTestEngine(env.crawl, {
    accountsOf: env.identity.listAccounts,
    fetchRecords: async () => [yRecord(1), { ...yRecord(2), onlineValidDetail: false }],
  });
  await firstEngine.runTasks();
  assert.equal(env.crawl.repository.getTask(firstTask.id).status, 'done');
  assert.equal(env.identity.listAccounts(artistId)[0].first_full_done, 0,
    '详情未完整核实时不得写完成位');

  db.close();
  db = openDatabase(dbPath);
  env = assemble(db);
  await env.startup.register(Promise.resolve());
  const retryTask = env.crawl.repository
    .listTasksByStatus(['queued', 'running', 'yielding'], { excludeRescans: true })
    .find((task) => task.scope === 'full_history');
  assert.ok(retryTask, '重启后未完成账号必须重新登记首次全量');

  const retryEngine = createTestEngine(env.crawl, {
    accountsOf: env.identity.listAccounts,
    fetchRecords: async () => [yRecord(1), yRecord(2)],
  });
  await retryEngine.runTasks();
  assert.equal(env.crawl.repository.getTask(retryTask.id).status, 'done');
  assert.equal(env.identity.listAccounts(artistId)[0].first_full_done, 1,
    '只有完整成功后才允许写完成位');
});
