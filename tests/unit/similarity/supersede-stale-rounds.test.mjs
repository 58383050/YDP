import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
import { createRoundReadRepository } from '../../../src/server/crawl/round-read-repository.js';

// 问题：同一画师在多轮抓取后会堆积多条旧 running 相似轮，且已被新抓取轮取代、仅剩 failed_retryable 的旧抓取轮永远无法结算，
// 导致每次推进都反复重扫旧轮并让通知栏长期卡在「相似度检索中」。

test('旧 running 相似轮被同画师更新 running 轮取代时直接收口，不再重复扫描配对', async () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const cards = [
    { workId: 1, pageKey: null, qualifiedNew: 1 },
    { workId: 2, pageKey: null, qualifiedNew: 1 },
  ];
  const r1 = repository.rounds.startRound({ artistId: 582, cards, relatedRoundId: 1 });
  const r2 = repository.rounds.startRound({ artistId: 582, cards, relatedRoundId: 10 });
  const r3 = repository.rounds.startRound({ artistId: 582, cards, relatedRoundId: 20 });

  const scannedRounds = [];
  const events = [];
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor: {
      async ensureBatch(pairs, context) {
        scannedRounds.push(context.roundId);
        return { completed: [], skipped: pairs.map((pair) => ({ pair })) };
      },
    },
    publish: (event) => events.push(event),
    cardsOf: () => cards,
    orderOf: () => cards.map((card) => ({ card })),
    relatedRoundOf: () => 20,
    roundSettledOf: () => false,
  });

  await runner.runPending({ artistId: 582 });

  // 旧两轮必须已收口为 completed，且不得触发对旧轮的配对扫描
  assert.equal(repository.view.getRoundById({ artistId: 582, roundId: r1.roundId }).status, 'completed');
  assert.equal(repository.view.getRoundById({ artistId: 582, roundId: r2.roundId }).status, 'completed');
  assert.equal(repository.view.getRoundById({ artistId: 582, roundId: r3.roundId }).status, 'running');
  assert.deepEqual(
    scannedRounds.filter((id) => id === r1.roundId || id === r2.roundId),
    [],
    '被新轮取代的旧 running 相似轮不得再进入配对扫描',
  );
  assert.equal(
    repository.rounds.listRunningRounds({ artistId: 582 }).length,
    1,
    '同画师只应保留最新一条 running 相似轮',
  );
  const completedIds = events
    .filter((e) => e.kind === 'similarity-complete')
    .map((e) => e.roundId)
    .sort((a, b) => a - b);
  assert.deepEqual(completedIds, [r1.roundId, r2.roundId]);
});

test('已被新抓取轮取代且无活跃任务的旧抓取轮（仅剩 failed_retryable）视为已结算，有活跃任务时仍保持未结算', async () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  db.prepare("INSERT INTO artist (id) VALUES (7)").run();
  db.prepare("INSERT INTO crawl_round (id, batch_id, kind, status, started_at) VALUES (1, 'b1', 'full-rescan', 'running', 1000)").run();
  db.prepare("INSERT INTO crawl_round (id, batch_id, kind, status, started_at) VALUES (2, 'b2', 'incremental', 'running', 2000)").run();
  // 旧轮 1 仅剩一条永不重试的 failed_retryable 任务；新轮 2 已有在途 running 任务
  db.prepare("INSERT INTO crawl_task (id, round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (101, 1, 7, 1, 'full_history', 'failed_retryable', 1000, 1000)").run();
  db.prepare("INSERT INTO crawl_task (id, round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (102, 2, 7, 1, 'incremental', 'running', 2000, 2000)").run();

  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const roundRead = createRoundReadRepository({ one, all });

  assert.equal(typeof roundRead.countActiveTasksForArtist, 'function', 'round-read-repository 应暴露 countActiveTasksForArtist');
  assert.equal(roundRead.countActiveTasksForArtist(1, 7), 0);
  assert.equal(roundRead.countActiveTasksForArtist(2, 7), 1);

  const cards = [{ workId: 1, pageKey: null, qualifiedNew: 1 }];
  const stores = createSimilarityStores(db, { clock: () => 3000 });
  const staleRound = stores.rounds.startRound({ artistId: 7, cards, relatedRoundId: 1 });

  const domain = createSimilarityDomain({
    db,
    crawlRepo: {
      ...roundRead,
      artistOfWork: () => 7,
    },
    waterfallFoundation: {
      repository: { cardsOf: () => cards, admittedPagesOf: () => [] },
      orderProjection: { orderKeys: () => cards.map((card) => ({ card })) },
    },
    identityRepo: { listSelection: () => [] },
    coverProvider: { factsOf: async () => [], coverOf: () => null },
    publish: () => {},
    clock: () => 3000,
  });

  domain.drive.onArtistProgress(7);
  for (let i = 0; i < 40; i += 1) {
    if (domain.read.getRoundById({ artistId: 7, roundId: staleRound.roundId }).status === 'completed') break;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.equal(
    domain.read.getRoundById({ artistId: 7, roundId: staleRound.roundId }).status,
    'completed',
    '已被新抓取轮取代且无在途任务的旧抓取轮应允许旧相似轮完成',
  );

  // 对照：若旧轮仍有 queued 在途任务，则不得提前判定已结算
  db.prepare("INSERT INTO crawl_round (id, batch_id, kind, status, started_at) VALUES (3, 'b3', 'full-rescan', 'running', 3000)").run();
  db.prepare("INSERT INTO crawl_round (id, batch_id, kind, status, started_at) VALUES (4, 'b4', 'incremental', 'running', 4000)").run();
  db.prepare("INSERT INTO crawl_task (id, round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (103, 3, 7, 1, 'full_history', 'queued', 3000, 3000)").run();
  db.prepare("INSERT INTO crawl_task (id, round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (104, 4, 7, 1, 'incremental', 'running', 4000, 4000)").run();
  const activeOldRound = stores.rounds.startRound({ artistId: 7, cards, relatedRoundId: 3 });
  domain.drive.onArtistProgress(7);
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(
    domain.read.getRoundById({ artistId: 7, roundId: activeOldRound.roundId }).status,
    'running',
    '旧抓取轮仍有 queued 在途任务时不得提前结算',
  );
});
