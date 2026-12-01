import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { comparePair, decideDirect, metricsOfPair } from '../../../src/server/similarity/comparator.js';
import { buildClusters } from '../../../src/server/similarity/cluster.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';

test('881 图片同画师相似度比较及聚簇：真实比较器与真实簇仓一致', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-881-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const bytes = Buffer.alloc(48 * 48 * 3, 0);
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = (i * 31) % 256;
  const sharp = (await import('sharp')).default;
  const coverA = await sharp(bytes, { raw: { width: 48, height: 48, channels: 3 } }).png().toBuffer();
  const coverB = coverA;
  const metrics = await metricsOfPair(coverA, coverB);
  assert.equal(decideDirect(metrics).hit, true, '同字节封面必须是 match，不能接受相反结果');
  assert.equal(comparePair(metrics), 'match');

  const stores = createSimilarityStores(db, { clock: () => 1700000000001 });
  const round = stores.rounds.startRound({
    artistId: 7,
    cards: [
      { workId: 101, pageKey: null },
      { workId: 102, pageKey: null },
      { workId: 103, pageKey: null },
    ],
  });
  const roundId = round.roundId ?? round.id;
  const executor = createPairExecutor({
    repository: stores.ports.executor,
    metricsOfPair: async () => metrics,
    comparePair,
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, coverA, coverState: 'ready' },
      { workId: pair.peerWorkId, pageKey: pair.peerPageKey, coverB, coverState: 'ready' },
    ],
  });
  const matchFact = await executor.ensure(
    { workId: 101, pageKey: null, peerWorkId: 102, peerPageKey: null },
    { artistId: 7, roundId },
  );
  assert.equal(matchFact.pairResult, 'match');
  const pages = [
    { workId: 101, pageKey: null },
    { workId: 102, pageKey: null },
    { workId: 103, pageKey: null },
  ];
  const clusters = buildClusters({ artistId: 7, pages, pairFacts: stores.pairs.listPairFacts(roundId) });
  assert.equal(clusters.length, 1, '比较器的 match 事实必须形成一个簇');
  assert.deepEqual(
    clusters[0].members.map((member) => member.workId).sort((a, b) => a - b),
    [101, 102],
    '未匹配的 103 不得并入同画师簇；簇不是手填的',
  );
  stores.clusters.replaceClusters(roundId, 7, clusters);
  const listed = stores.clusters.listClusters(roundId);
  assert.equal(listed.length, 1, '簇仓读回必须只有比较器产出的那一簇');
  assert.deepEqual(
    listed[0].members.map((member) => member.workId).sort((a, b) => a - b),
    [101, 102],
  );
});
