import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';

// RUN-02／GM-320：走 createSimilarityDomain 生产装配 ＋ 真实 orderKeys。
// 前置：画师 8 已有一轮完成簇 {B1,B2}（锚定首位），画师 7 本轮 A1/A3 成簇后落在全流末尾。
// 真实前后全流都是 [B1, B2, A1, A3] ⇒ 仅完成提示；其他画师的簇必须原样保留。
async function noisePng(seed) {
  const raw = Buffer.alloc(48 * 48 * 3);
  for (let i = 0; i < raw.length; i += 1) raw[i] = (seed * 43 + i * 67) % 251;
  return sharp(raw, { raw: { width: 48, height: 48, channels: 3 } }).png().toBuffer();
}

function waitCompleted(read, artistId) {
  return new Promise((resolve) => {
    let tries = 0;
    const tick = () => {
      const round = read.getLatestRound(artistId);
      if (round?.status === 'completed' || tries > 200) return resolve(round ?? null);
      tries += 1;
      setTimeout(tick, 10);
    };
    tick();
  });
}

test('1068 生产装配下跨画师全流比较：无换序仅完成提示，其他画师簇保留', async (t) => {
  const env = createWaterfallEnv(t);
  const owner = env.seed.artist({});
  const other = env.seed.artist({});
  const round = env.seed.round();
  const b1 = env.seed.work({ source: 'Y', sourcePid: 'b1', postedAt: 50 });
  const b2 = env.seed.work({ source: 'Y', sourcePid: 'b2', postedAt: 400 });
  const a1 = env.seed.work({ source: 'Y', sourcePid: 'a1', postedAt: 100 });
  const a3 = env.seed.work({ source: 'Y', sourcePid: 'a3', postedAt: 300 });
  for (const workId of [b1, b2]) env.seed.release({ roundId: round.id, artistId: other, source: 'Y', workId });
  for (const workId of [a1, a3]) env.seed.release({ roundId: round.id, artistId: owner, source: 'Y', workId });

  // 画师 8 的前置完成簇：同一真库的相似店，与生产域共用持久事实。
  const stores = createSimilarityStores(env.db, { clock: env.clock });
  const seeded = stores.rounds.startRound({ artistId: other, cards: [{ workId: b1, pageKey: null }, { workId: b2, pageKey: null }] });
  stores.commit.completeRound({
    roundId: seeded.roundId,
    build: () => [{
      artistId: other,
      anchor: { workId: b1, pageKey: null },
      members: [{ workId: b1, pageKey: null, qualifiedNew: 0 }, { workId: b2, pageKey: null, qualifiedNew: 0 }],
    }],
    decide: () => false,
  });

  const published = [];
  // 封面字节由 @B06 供货；本用例按同一注入接缝给同字节封面，让真实比较器判出 match。
  const cover = await noisePng(5);
  const similarity = { read: null };
  const waterfall = createWaterfallDomain({
    db: env.db,
    identityRepo: env.identityRepo,
    crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo,
    adapterRegistry: env.adapterRegistry,
    similarityRead: () => similarity.read,
    clock: env.clock,
  });
  const domain = createSimilarityDomain({
    db: env.db,
    // 画师 8 的抓取轮不结算：其 running 轮不推进，前置完成簇即「当前生效簇」。
    crawlRepo: {
      countUnsettledTasksForArtist: (roundId, artistId) => (artistId === other ? 1 : 0),
      countPendingWorksForArtist: () => 0,
      hasUnsettledRescanForArtistRound: () => false,
      latestTaskRoundForArtist: () => 5,
      artistOfWork: () => owner,
    },
    waterfallFoundation: {
      repository: waterfall.repository,
      orderProjection: waterfall.orderProjection,
    },
    identityRepo: env.identityRepo,
    coverProvider: {
      factsOf: async (pair) => [
        { workId: pair.workId, pageKey: pair.pageKey, cover, coverState: 'ready' },
        { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover, coverState: 'ready' },
      ],
      coverOf: () => cover,
    },
    publish: (detail) => published.push(detail),
    clock: env.clock,
  });
  similarity.read = domain.read;

  domain.drive.onEntry();
  const done = await waitCompleted(domain.read, owner);
  assert.equal(done.status, 'completed');
  assert.equal(done.reordered, false, '全流 [B1,B2,A1,A3] 前后一致，仅完成提示');
  assert.deepEqual(
    published.filter((event) => event.kind === 'similarity-complete' && event.artistId === owner).map((event) => event.reordered),
    [false],
  );
  // 其他画师的生效簇＝其最近完成轮（本轮为它新开的 running 轮不改变生效簇）。
  const otherRound = stores.ports.read.getLatestCompletedRound(other);
  const otherClusters = stores.ports.read.listClusters(otherRound.roundId);
  assert.deepEqual(
    otherClusters.map((cluster) => cluster.members.map((member) => member.workId)),
    [[b1, b2]],
    '其他画师的完成簇必须原样保留',
  );
  assert.deepEqual(waterfall.view.buildView({}).items.map((card) => card.workId), [b1, b2, a1, a3]);
});
