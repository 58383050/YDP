import { test } from 'node:test';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { setupCrawl, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { fakePixiv } from '../platform/_fixture.js';
import { stubPool } from '../platform/_refresh-helpers.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createCoverConnection } from '../../../src/server/cover/similarity-provider.js';

test('SUP-02 reentry keeps the completed round while a new Pixiv work has unknown pages', async (t) => {
  const fake = await fakePixiv(t);
  fake.state.illustIds = [6];
  fake.state.pages500 = true;
  const pixiv = createPixivClient({ origin: fake.origin });
  const records = createRecordFetcher({
    login: { cookiesFor: () => 'PHPSESSID=777_sid-ok-1' },
    clients: () => pixiv, pool: stubPool(),
  });
  const { db, repository, rounds, scheduler, queue, clock } = setupCrawl(t);
  db.exec('INSERT INTO artist (id) VALUES (1)');
  const identityRepo = createIdentityRepository(db);
  identityRepo.setSelection(1, true);
  const waterfallFoundation = createWaterfallDomain({
    db, crawlRepo: repository, identityRepo, clock,
    libraryRepo: { listFiles: () => [] }, adapterRegistry: createAdapterRegistry(db),
  });
  const cover = createCoverConnection();
  const bytes = await sharp({ create: { width: 12, height: 12, channels: 3, background: '#369' } }).png().toBuffer();
  let coverCalls = 0;
  cover.connect({ getCover: async () => {
    coverCalls += 1;
    return { ok: true, bytes };
  } });
  const events = [];
  const { read, drive } = createSimilarityDomain({
    db, crawlRepo: repository, coverProvider: cover.provider, clock, identityRepo, waterfallFoundation,
    publish: ({ kind }) => events.push(kind),
  });
  let platform = 'Y';
  const { engine } = createCrawlEngineWiring({
    db, crawlRepo: repository, crawlRounds: rounds, crawlScheduler: scheduler, crawlQueue: queue, clock,
    accountRecordsOf: (source, uid, auth) => source === 'Y' ? [yRecord(5)] : records.fetchAccountRecords(source, uid, auth),
    authorizationOf: () => ({ accountUid: 'local' }),
    accountsOf: () => [{ platform, accountUid: '42' }],
    coverProvider: cover.provider, similarity: drive.admit,
  });
  async function crawl() {
    const { id } = rounds.ensureStartupRound();
    scheduler.ensureTask({ roundId: id, artistId: 1, scope: 'incremental' });
    await engine.runTasks();
    return id;
  }
  await crawl();
  drive.onEntry();
  await new Promise((resolve) => setImmediate(resolve));
  const completed = read.getLatestRound(1);
  assert.equal(completed.status, 'completed');

  platform = 'P';
  const current = await crawl();
  assert.ok(fake.requests.some(({ path }) => path === '/ajax/illust/6/pages'));
  assert.equal(repository.getRound(current).status, 'settling');
  assert.deepEqual(repository.listWorksByRound(current).map(({ release_state }) => release_state), ['gate_pending']);
  assert.equal(waterfallFoundation.repository.admittedPagesOf(1, current), null);
  events.length = 0;
  coverCalls = 0;
  drive.onEntry();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(read.getLatestRound(1), completed);
  assert.deepEqual(events, []);
  assert.equal(coverCalls, 0);
});

test('SUP-02 reopening a completed unchanged selection reuses its persisted round', (t) => {
  const { db, clock } = setupCrawl(t);
  const { ports } = createSimilarityStores(db, { clock });
  const cards = [{ workId: 1, pageKey: 'p0' }];
  const started = ports.runner.startRound({ artistId: 1, cards });
  ports.runner.completeRound({ roundId: started.roundId, build: () => [], decide: () => false });
  const reopened = createSimilarityStores(db, { clock }).ports.runner.startRound({ artistId: 1, cards, reuseCompleted: true });
  assert.deepEqual(reopened, { roundId: started.roundId, reused: true, status: 'completed' });
  const changed = ports.runner.startRound({ artistId: 1, cards: [...cards, { workId: 2, pageKey: 'p0' }] });
  assert.equal(changed.reused, false);
});

test('SUP-02 reentry skips warmup for unchanged pages across queued, running and settled startup rounds', async (t) => {
  const { db, clock, rounds, scheduler, repository } = setupCrawl(t);
  let pages = [{ workId: 1, pageKey: 'p0' }];
  let admitted = pages;
  let coverCalls = 0;
  const events = [];
  const { read, drive } = createSimilarityDomain({
    db, clock, crawlRepo: repository,
    identityRepo: { listSelection: () => [1] },
    waterfallFoundation: {
      repository: { cardsOf: () => pages, admittedPagesOf: () => admitted },
      orderProjection: { orderKeys: () => [] },
    },
    coverProvider: { coverOf: async () => { coverCalls += 1; }, factsOf: async () => [] },
    publish: (event) => events.push(event.kind),
  });
  function settledStartup() {
    const round = rounds.ensureStartupRound();
    const { task } = scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
    scheduler.complete(task.id);
    assert.equal(rounds.closeIfIdle(round.id), true);
    return round.id;
  }
  const prior = settledStartup();
  drive.onEntry();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(read.getLatestRound(1).status, 'completed');
  events.length = 0;
  coverCalls = 0;
  const queued = rounds.ensureStartupRound();
  const { task } = scheduler.ensureTask({ roundId: queued.id, artistId: 1, scope: 'incremental' });
  const original = read.getLatestRound(1);
  for (const status of ['queued', 'running']) {
    repository.updateTask(task.id, { status });
    drive.onEntry();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual({ events: [...events], coverCalls }, { events: [], coverCalls: 0 });
    assert.deepEqual(read.getLatestRound(1), original);
  }
  scheduler.complete(task.id);
  assert.equal(rounds.closeIfIdle(queued.id), true);
  assert.notEqual(settledStartup(), prior);
  drive.onEntry();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual({ events: [...events], coverCalls }, { events: [], coverCalls: 0 });
  const next = rounds.ensureStartupRound();
  const { task: nextTask } = scheduler.ensureTask({ roundId: next.id, artistId: 1, scope: 'incremental' });
  admitted = [...pages, { workId: 2, pageKey: 'p0' }];
  drive.onEntry();
  assert.deepEqual(events, ['similarity-started']);
  assert.equal(coverCalls, 2);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(read.getLatestRound(1).status, 'running');
  pages = admitted;
  scheduler.complete(nextTask.id);
  assert.equal(rounds.closeIfIdle(next.id), true);
  // The newly published page expands the running round and requires an actual pair.
  drive.onRoundClosed(next.id);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(read.getLatestRound(1).status, 'running');
});

test('SUP-02 close starts a new similarity round if pages arrived after an unchanged entry', async (t) => {
  const { db, clock, rounds, scheduler, repository } = setupCrawl(t);
  let pages = [{ workId: 1, pageKey: 'p0' }];
  const events = [];
  const { read, drive } = createSimilarityDomain({
    db, clock, crawlRepo: repository,
    identityRepo: { listSelection: () => [1] },
    waterfallFoundation: {
      repository: { cardsOf: () => pages, admittedPagesOf: () => pages },
      orderProjection: { orderKeys: () => [] },
    },
    coverProvider: { coverOf: async () => {}, factsOf: async () => [] },
    publish: ({ kind }) => events.push(kind),
  });
  drive.onEntry();
  await new Promise((resolve) => setImmediate(resolve));
  const previous = read.getLatestRound(1);
  assert.equal(previous.status, 'completed');
  events.length = 0;
  const round = rounds.ensureStartupRound();
  const { task } = scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  drive.onEntry();
  assert.deepEqual(events, []);
  pages = [...pages, { workId: 2, pageKey: 'p0' }];
  scheduler.complete(task.id);
  assert.equal(rounds.closeIfIdle(round.id), true);
  drive.onRoundClosed(round.id);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(events, ['similarity-started']);
  assert.notEqual(read.getLatestRound(1).roundId, previous.roundId);
});
