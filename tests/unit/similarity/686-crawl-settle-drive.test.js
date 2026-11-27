import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { createSimilarityDrive } from '../../../src/server/similarity/drive.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';

// GM-303：抓取结算必须真实驱动相似轮——不是「进页时才跑一次」。
// 关轮是抓取侧唯一的可信终止时刻（rounds.closeIfIdle），相似轮按它续跑并完成。
test('686 抓取结算驱动：关轮后 running 轮续跑到完成', async () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const crawlRepo = createCrawlRepository(db, { clock: () => 1000 });
  const round = crawlRepo.createRound({ batchId: 'b1', kind: 'incremental', startedAt: 1000 });
  const similarity = createSimilarityStores(db, { clock: () => 1000 });
  const executor = createPairExecutor({
    repository: similarity.ports.executor,
    metricsOfPair: async () => ({}),
    comparePair: () => 'match',
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState: 'ready' },
      { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState: 'ready' },
    ],
  });
  const events = [];
  const runner = createSimilarityRunner({
    repository: similarity.ports.runner,
    executor,
    publish: (detail) => events.push(detail),
    cardsOf: () => [],
    orderOf: ({ artistIds, clustersOf }) =>
      artistIds.flatMap((id) => (clustersOf(id) ?? []).flatMap((cluster) => cluster.members.map((member) => ({ card: member })))),
    relatedRoundOf: () => round.id,
    roundSettledOf: () => true,
    warmAdmitted: () => {},
  });
  similarity.rounds.startRound({
    artistId: 7,
    cards: [{ workId: 1, pageKey: null, qualifiedNew: 1 }, { workId: 2, pageKey: null }],
    relatedRoundId: round.id,
  });
  const drive = createSimilarityDrive({ runner, listSelection: () => [] });
  drive.onRoundClosed(round.id);
  for (let i = 0; i < 200 && similarity.view.getLatestRound(7).status !== 'completed'; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  const done = similarity.view.getLatestRound(7);
  assert.equal(done.status, 'completed');
  assert.equal(done.completedSeq, 1);
  assert.equal(events.filter((event) => event.kind === 'similarity-complete').length, 1);
});

// 同一接线经真实关轮入口（rounds.closeIfIdle 唯一结算位）触发，不靠测试直接调驱动。
test('686 关轮唯一入口触发结算驱动', async () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const crawlRepo = createCrawlRepository(db, { clock: () => 1000 });
  const similarity = createSimilarityStores(db, { clock: () => 1000 });
  const executor = createPairExecutor({
    repository: similarity.ports.executor,
    metricsOfPair: async () => ({}),
    comparePair: () => 'match',
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState: 'ready' },
      { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState: 'ready' },
    ],
  });
  const events = [];
  const runner = createSimilarityRunner({
    repository: similarity.ports.runner,
    executor,
    publish: (detail) => events.push(detail),
    cardsOf: () => [],
    orderOf: ({ artistIds, clustersOf }) =>
      artistIds.flatMap((id) => (clustersOf(id) ?? []).flatMap((cluster) => cluster.members.map((member) => ({ card: member })))),
    relatedRoundOf: () => null,
    roundSettledOf: () => true,
    warmAdmitted: () => {},
  });
  const drive = createSimilarityDrive({ runner, listSelection: () => [] });
  const rounds = createRounds({
    repository: crawlRepo,
    clock: () => 1000,
    listVersions: () => [],
    onRoundClosed: (roundId) => drive.onRoundClosed(roundId),
  });
  const round = crawlRepo.createRound({ batchId: 'b2', kind: 'incremental', startedAt: 1000 });
  similarity.rounds.startRound({
    artistId: 7,
    cards: [{ workId: 1, pageKey: null, qualifiedNew: 1 }, { workId: 2, pageKey: null }],
    relatedRoundId: round.id,
  });

  assert.equal(rounds.closeIfIdle(round.id), true);
  for (let i = 0; i < 200 && similarity.view.getLatestRound(7).status !== 'completed'; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.equal(crawlRepo.getRound(round.id).status, 'closed');
  assert.equal(similarity.view.getLatestRound(7).status, 'completed');
  assert.equal(events.filter((event) => event.kind === 'similarity-complete').length, 1);
});
