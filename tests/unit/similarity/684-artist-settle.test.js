import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';

// GM-301/319：相似轮的完成判定按画师维度——同一抓取轮里别的画师还有待发布作品时，
// 本画师的轮仍可完成（不得拿全轮计数当门槛）。
async function noisePng(seed) {
  const raw = Buffer.alloc(48 * 48 * 3);
  for (let i = 0; i < raw.length; i += 1) raw[i] = (seed * 41 + i * 59) % 251;
  return sharp(raw, { raw: { width: 48, height: 48, channels: 3 } }).png().toBuffer();
}

async function waitCompleted(read, artistId) {
  for (let i = 0; i < 200; i += 1) {
    const round = read.getLatestRound(artistId);
    if (round?.status === 'completed') return round;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  return read.getLatestRound(artistId);
}

test('684/686 同轮他画师有待发布作品时本画师仍可完成', async () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const cover = await noisePng(3);
  const cards = [
    { workId: 1, pageKey: null, qualifiedNew: 1 },
    { workId: 2, pageKey: null, qualifiedNew: 0 },
  ];
  const domain = createSimilarityDomain({
    db,
    crawlRepo: {
      countUnsettledTasksForArtist: () => 0,
      // 全轮计数：另一个画师（8）在本轮还有 2 件待发布；本画师 0 件。
      countPendingWorks: () => 2,
      countPendingWorksForArtist: (roundId, artistId) => (artistId === 7 ? 0 : 2),
      hasUnsettledRescanForArtistRound: () => false,
      latestTaskRoundForArtist: () => 5,
      artistOfWork: () => 7,
    },
    waterfallFoundation: {
      repository: { cardsOf: () => cards, admittedPagesOf: () => [] },
      orderProjection: { orderKeys: () => cards.map((card) => ({ card })) },
    },
    identityRepo: { listSelection: () => [7] },
    coverProvider: {
      factsOf: async (pair) => [
        { workId: pair.workId, pageKey: pair.pageKey, cover, coverState: 'ready' },
        { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover, coverState: 'ready' },
      ],
      coverOf: () => cover,
    },
    publish: () => {},
    clock: () => 1000,
  });
  // 进页是生产驱动：开轮并按本画师推进，全轮计数（他画师 2 件待发布）不参与完成判定。
  domain.drive.onEntry();
  const round = await waitCompleted(domain.read, 7);
  assert.equal(round?.status, 'completed');
  assert.equal(round.clusters.length, 1, '同封面两张卡应判 match 并成簇');
  assert.deepEqual(
    round.clusters[0].members.map((member) => member.workId).sort((a, b) => a - b),
    [1, 2],
  );
});
