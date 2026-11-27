import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';

// GM-085：比较算法在生产只有一份实现（similarity/comparator.js），由组合根注入逐对执行器。
// 用「只供封面事实、不供比较函数」的 coverProvider 构造组合根：若执行器仍向提供方取
// metricsOfPair/comparePair，这里必然抛错；只有组合根真注入比较器时，进页驱动才能把这一对
// 判成 match 并物化成簇（读面 getLatestRound 的簇投影即落账证据）。
async function noisePng(seed) {
  const width = 48;
  const height = 48;
  const raw = Buffer.alloc(width * height * 3);
  for (let i = 0; i < raw.length; i += 1) raw[i] = (seed * 37 + i * 61) % 251;
  return sharp(raw, { raw: { width, height, channels: 3 } }).png().toBuffer();
}

async function waitCompleted(read, artistId) {
  for (let i = 0; i < 200; i += 1) {
    const round = read.getLatestRound(artistId);
    if (round?.status === 'completed') return round;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  return read.getLatestRound(artistId);
}

test('681 生产注入：组合根用 comparator.js 判定，不向封面提供方取比较函数', async () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const cover = await noisePng(7);
  const cards = [
    { workId: 1, pageKey: null, qualifiedNew: 1 },
    { workId: 2, pageKey: null, qualifiedNew: 0 },
  ];
  const domain = createSimilarityDomain({
    db,
    crawlRepo: {
      countUnsettledTasksForArtist: () => 0,
      countPendingWorks: () => 0,
      hasUnsettledRescanForArtistRound: () => false,
      latestTaskRoundForArtist: () => null,
      artistOfWork: () => 7,
    },
    waterfallFoundation: {
      repository: { cardsOf: () => cards, admittedPagesOf: () => [] },
      orderProjection: { orderKeys: () => [] },
    },
    identityRepo: { listSelection: () => [7] },
    coverProvider: {
      // 只供封面事实，不供 metricsOfPair/comparePair。
      factsOf: async (pair) => [
        { workId: pair.workId, pageKey: pair.pageKey, cover, coverState: 'ready' },
        { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover, coverState: 'ready' },
      ],
      coverOf: () => cover,
    },
    publish: () => {},
    clock: () => 1000,
  });

  assert.equal(typeof domain.drive.onEntry, 'function', '进页驱动是生产入口');
  domain.drive.onEntry();
  const round = await waitCompleted(domain.read, 7);
  assert.equal(round?.status, 'completed');
  assert.equal(round.clusters.length, 1, '同一张封面对自身判 match，应合成一个簇');
  assert.deepEqual(
    round.clusters[0].members.map((member) => member.workId).sort((a, b) => a - b),
    [1, 2],
  );
});
