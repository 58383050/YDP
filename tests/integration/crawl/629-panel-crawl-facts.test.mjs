import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createHandler } from '../../../src/server/http.js';
import { createPanelRoutes } from '../../../src/server/artist-panel/routes.js';
import { createArtistCrawlRead } from '../../../src/server/crawl/artist-panel-read.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { listenFree } from '../_listen.js';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';

const NOW = 1_700_000_000_000;

function createPanelFixture(t) {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  migrate(db);
  const identity = createIdentityRepository(db);
  const repository = createCrawlRepository(db);
  return {
    db, identity, repository,
    addArtist(id, name) {
      db.prepare("INSERT INTO artist (id, status) VALUES (?, 'confirmed')").run(id);
      identity.setCurrentName(id, name, 'manual');
    },
    addRound({ batchId = 'b1', kind = 'incremental' } = {}) {
      return repository.createRound({ kind, batchId, startedAt: NOW });
    },
    addTask({ roundId, artistId, status = 'done', completedAt = NOW }) {
      const task = repository.createTask({ roundId, artistId, scope: 'incremental', tier: 1, now: NOW });
      repository.updateTask(task.id, { status, updatedAt: completedAt });
      return task;
    },
  };
}

test('629 panel HTTP reads real rescan queue and latest successful crawl', async (t) => {
  const fixture = createPanelFixture(t);
  const { db, identity, repository } = fixture;
  fixture.addArtist(1, 'Artist');
  db.exec("INSERT INTO source_adapter (source, state) VALUES ('X', 'active'), ('Q', 'disabled')");
  db.exec("INSERT INTO account (artist_id, platform, account_uid) VALUES (1, 'X', '777'), (1, 'Q', '888')");
  const routes = createPanelRoutes({
    repo: identity, readCrawl: () => createArtistCrawlRead(db), otherSourceKeys: createPriorityResolver(db).availableSources,
  });
  const server = createServer(createHandler({ routes }));
  const port = await listenFree(server);
  t.after(() => server.close());
  const row = async () => (await (await fetch(`http://127.0.0.1:${port}/api/artist-panel`)).json()).artists[0];
  createRescanQueue({ repository, clock: () => NOW }).submit(1);
  assert.equal((await row()).tasks[0].state, 'queued');
  assert.equal((await row()).lastSuccessAt, null);
  const round = fixture.addRound({ batchId: 'ok' });
  fixture.addTask({ roundId: round.id, artistId: 1, status: 'done', completedAt: NOW });
  const completed = repository.listTasksByRound(round.id)[0];
  repository.appendTaskEvent({ taskId: completed.id, ts: NOW, kind: 'source_fetched', detail: { source: 'Y' } });
  repository.setRoundStatus(round.id, 'closed', { endedAt: NOW + 1 });
  const failed = fixture.addRound({ batchId: 'failed', kind: 'full-rescan' });
  const rescan = repository.createTask({ roundId: failed.id, artistId: 1, scope: 'full_history', tier: 1, now: NOW + 20 });
  repository.recordRescanExecution(repository.listRescanByStatus(['queued'])[0].id, failed.id);
  repository.updateTask(rescan.id, { status: 'failed_terminal' });
  const result = await row();
  assert.deepEqual(result.otherSources.map(({ platform, accounts }) =>
    [platform, accounts.map(({ accountUid }) => accountUid)]), [['X', ['777']]]);
  assert.equal(result.lastSuccessAt, NOW);
  assert.ok(result.tasks.some(({ id, state }) => id === rescan.id && state === 'failed'));
});


test('629 rescan retries keep one linked task visible until success', async (t) => {
  const crawl = setupCrawl(t);
  const { db, queue } = crawl;
  const read = id => createArtistCrawlRead(db)(id);
  let attempts = 0;
  let duringRetry;
  let firstId;
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'artist' }],
    fetchRecords: async () => {
      attempts += 1;
      if (attempts === 1) {
        firstId = read(1).tasks[0].id;
        throw new Error('temporary_failure');
      }
      duringRetry = read(1).tasks;
      return [];
    },
  });
  queue.submit(1);
  assert.deepEqual(read(1).tasks.map(({ id, state }) => ({ id, state })), [{ id: null, state: 'queued' }]);
  await engine.enqueueRescan();
  assert.equal(attempts, 2);
  assert.ok(firstId > 0);
  assert.deepEqual(duringRetry.map(({ id, state }) => ({ id, state })), [{ id: firstId, state: 'scanning' }]);
  assert.deepEqual(read(1).tasks, []);
});

test('629 rescan close wakes its running similarity round after the queue settles', async (t) => {
  const crawl = setupCrawl(t);
  const { db, clock, repository, queue } = crawl;
  const events = [];
  const pages = [{ workId: 1, pageKey: 'p0' }];
  const { read, drive } = createSimilarityDomain({
    db, clock, crawlRepo: repository, identityRepo: { listSelection: () => [1] },
    waterfallFoundation: {
      repository: { cardsOf: () => pages, admittedPagesOf: () => pages },
      orderProjection: { orderKeys: () => [] },
    },
    coverProvider: { coverOf: async () => {}, factsOf: async () => [] },
    publish: ({ kind }) => events.push(kind),
  });
  const { entry } = queue.submit(1);
  let queueStatusAtClose;
  const rounds = createRounds({
    repository, clock, listVersions: createVersions(db).listByWork,
    onRoundClosed(roundId) {
      queueStatusAtClose = repository.getRescan(entry.id).status;
      drive.onRoundClosed(roundId);
    },
  });
  let begin;
  let finish;
  const started = new Promise((resolve) => { begin = resolve; });
  const blocked = new Promise((resolve) => { finish = resolve; });
  const engine = createTestEngine({ ...crawl, rounds }, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'artist' }],
    fetchRecords: async () => {
      begin();
      await blocked;
      return [];
    },
  });
  const rescan = engine.enqueueRescan();
  await started;
  try {
    drive.onEntry();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(read.getLatestRound(1).status, 'running');
  } finally {
    finish();
    await rescan;
  }
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(queueStatusAtClose, 'done');
  assert.equal(read.getLatestRound(1).status, 'completed');
  assert.deepEqual(events, ['similarity-started', 'similarity-complete']);
});
