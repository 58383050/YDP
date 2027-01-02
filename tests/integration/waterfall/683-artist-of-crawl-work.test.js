// B05 M5 整改 r5e（一审 r4 N-03）：作品归属读面读 crawl_work 既有归属事实，不限已发布集合——
// 候选阶段（similarity/admission.js:25）调用的作品此时尚未发布，若只查已发布集合必得 null。
// r15-04（S-03）：归属与轮次查询已拆成两个模块，归属读面直接由抓取域导出，不经瀑布流转发。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createSimilarityAdmission } from '../../../src/server/similarity/admission.js';
import { createArtistOfWorkRepository } from '../../../src/server/crawl/artist-of-work-repository.js';
import { createRoundReadRepository } from '../../../src/server/crawl/round-read-repository.js';

test('683 artistOfWork 未发布行：返回 crawl_work 登记的 artist_id（改前为 null）', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: '9001', postedAt: 100 });
  const row = env.crawlRepo.recordWork({
    roundId: round.id,
    source: 'Y',
    workId,
    artistId,
    releaseState: 'candidate',
    now: env.clock(),
  });
  assert.equal(row.release_state, 'candidate');
  assert.equal(env.crawlRepo.artistOfWork(workId), artistId);
});

test('683 artistOfWork 已发布行：仍返回原 artist_id，不回退', (t) => {
  const env = createWaterfallEnv(t);
  const artistA = env.seed.artist({});
  const artistB = env.seed.artist({});
  const round = env.seed.round();
  const workA = env.seed.work({ source: 'Y', sourcePid: '9101', postedAt: 100 });
  const workB = env.seed.work({ source: 'D', sourcePid: '9102', postedAt: 200 });
  env.seed.release({ roundId: round.id, artistId: artistA, source: 'Y', workId: workA });
  env.seed.release({ roundId: round.id, artistId: artistB, source: 'D', workId: workB });
  assert.equal(env.crawlRepo.artistOfWork(workA), artistA);
  assert.equal(env.crawlRepo.artistOfWork(workB), artistB);
});

test('683 artistOfWork 跨轮多行同画师：仍返回该画师，不因后一轮登记行改变', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const firstRound = env.seed.round();
  const secondRound = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: '9301', postedAt: 100 });
  env.crawlRepo.recordWork({
    roundId: firstRound.id,
    source: 'Y',
    workId,
    artistId,
    releaseState: 'candidate',
    now: env.clock(),
  });
  env.seed.release({ roundId: secondRound.id, artistId, source: 'Y', workId });
  assert.equal(env.crawlRepo.artistOfWork(workId), artistId);
});

test('683 候选阶段准入：未发布作品经真实归属读面解析画师，不再抛 artist_not_found', async (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  env.crawlRepo.createTask({
    roundId: round.id,
    artistId,
    tier: 1,
    scope: 'incremental',
    now: env.clock(),
  });
  const published = env.seed.work({ source: 'Y', sourcePid: '9201', postedAt: 100 });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: published });
  const candidate = env.seed.work({ source: 'Y', sourcePid: '9202', postedAt: 200 });
  env.crawlRepo.recordWork({
    roundId: round.id,
    source: 'Y',
    workId: candidate,
    artistId,
    releaseState: 'candidate',
    now: env.clock(),
  });

  const ensured = [];
  const admission = createSimilarityAdmission({
    executor: { ensureBatch: async (pairs) => { ensured.push(...pairs); } },
    admittedPagesOf: env.repository.admittedPagesOf,
    artistOf: env.crawlRepo.artistOfWork,
    coverOf: () => {},
  });
  assert.deepEqual(await admission.similarity({ workId: candidate }), { ok: true });
  assert.ok(ensured.length > 0, '候选页与同画师已准入页的必要对必须逐对落账');
  assert.ok(ensured.every((pair) => pair.workId === candidate || pair.peerWorkId === candidate));
});

// r15-04 S-03 共灭性反证：归属读面与轮次读面各自只归属一个问题。
// ① 整块拿掉轮次读面 → 归属断言仍成立（归属不依赖轮次查询）；
// ② 整块拿掉归属读面 → 轮次查询仍逐个可调用（轮次不依赖归属）；
// ③ 转发壳已拆除：瀑布流仓库不再导出 artistOf（归属只走抓取域归属读面）。
const ROUND_READ_KEYS = [
  'roundFacts', 'latestTaskRoundForArtist', 'countUnsettledTasksForArtist', 'countActiveTasksForArtist',
  'countPendingWorksForArtist', 'hasUnsettledRescanForArtistRound', 'recoveryRoundsForArtist',
  'workAttemptedInRound', 'workReleasedInRound', 'artistRoundWorks',
];

test('683 归属读面与轮次读面各只导出一个问题的输出：两模块导出面不重叠', () => {
  const stub = { one: () => null, all: () => [] };
  const ownership = Object.keys(createArtistOfWorkRepository(stub)).sort();
  const rounds = Object.keys(createRoundReadRepository(stub)).sort();
  assert.deepEqual(ownership, ['artistOfWork']);
  assert.deepEqual(rounds, [...ROUND_READ_KEYS].sort());
  assert.equal(ownership.some((key) => rounds.includes(key)), false, '两问题不得共处一个导出面');
});

function seedOwnership(t) {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: '9401', postedAt: 100 });
  env.crawlRepo.recordWork({ roundId: round.id, source: 'Y', workId, artistId, releaseState: 'candidate', now: env.clock() });
  return { env, artistId, round, workId };
}

test('683 拿掉轮次读面：作品归属输出仍成立', (t) => {
  const { env, artistId, workId } = seedOwnership(t);
  for (const key of ROUND_READ_KEYS) delete env.crawlRepo[key];
  assert.equal(env.crawlRepo.artistOfWork(workId), artistId, '归属读面不依赖轮次查询');
  assert.equal(Object.hasOwn(env.repository, 'artistOf'), false, '瀑布流不再转发归属');
});

test('683 拿掉归属读面：轮次查询输出仍逐项成立', (t) => {
  const { env, artistId, round, workId } = seedOwnership(t);
  delete env.crawlRepo.artistOfWork;
  assert.deepEqual(env.crawlRepo.artistRoundWorks(round.id, artistId).map(row => row.workId), [workId]);
  assert.deepEqual(env.crawlRepo.roundFacts(round.id), { kind: 'incremental', startedAt: env.clock() });
  assert.equal(env.crawlRepo.latestTaskRoundForArtist(artistId), null);
  assert.equal(env.crawlRepo.countUnsettledTasksForArtist(round.id, artistId), 0);
  assert.equal(env.crawlRepo.countActiveTasksForArtist(round.id, artistId), 0);
  assert.equal(env.crawlRepo.countPendingWorksForArtist(round.id, artistId), 1);
  assert.equal(env.crawlRepo.hasUnsettledRescanForArtistRound(artistId, round.id), false);
  assert.deepEqual(env.crawlRepo.recoveryRoundsForArtist(artistId, { beforeStartedAt: env.clock() }), []);
  assert.equal(env.crawlRepo.workAttemptedInRound({ roundId: round.id, workId, source: 'Y' }), true);
  assert.equal(env.crawlRepo.workReleasedInRound({ roundId: round.id, workId, source: 'Y' }), false);
});
