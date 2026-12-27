// B05 M5 整改 r10-b03：准入页身份按真实读面逐页产出（§.1 WF/REPO:admittedPagesOf）。
// 缺陷：候选行一径 pageKey=null，P 源 p0/p1 两页被压成一个 null 身份，必要对只剩 peerPageKey=null。
// 反证：把候选页身份改回 null（或删掉真实读面接线），本文件用例必须红。
// r11-b03：候选存储行只允许在唯一解包点读下划线列——用例以存储行读取扫描钉住单点解包，散布直读实现红。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createSimilarityAdmission } from '../../../src/server/similarity/admission.js';

function admissionWith(env, ensured) {
  return createSimilarityAdmission({
    executor: { ensureBatch: async (pairs) => { ensured.push(...pairs); } },
    admittedPagesOf: env.repository.admittedPagesOf,
    artistOf: env.crawlRepo.artistOfWork,
    coverOf: () => {},
  });
}

function trackCandidateRowReads(env) {
  const reads = [];
  const listWorksByState = env.crawlRepo.listWorksByState.bind(env.crawlRepo);
  const isCandidateSet = (states) => states.length === 2
    && states.includes('candidate')
    && states.includes('gate_pending');
  env.crawlRepo.listWorksByState = (roundId, states) => {
    const rows = listWorksByState(roundId, states);
    if (!isCandidateSet(states)) return rows;
    return rows.map((row) => new Proxy(row, {
      get(target, key) {
        if (typeof key === 'string' && key.includes('_')) reads.push(key);
        return target[key];
      },
    }));
  };
  return reads;
}

function seedCandidate({ env, source, sourcePid, postedAt, pages = 0 }) {
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  env.crawlRepo.createTask({
    roundId: round.id,
    artistId,
    tier: 1,
    scope: 'incremental',
    now: env.clock(),
  });
  const workId = env.seed.work({ source, sourcePid, postedAt, pages });
  env.crawlRepo.recordWork({
    roundId: round.id,
    source,
    workId,
    artistId,
    releaseState: 'candidate',
    now: env.clock(),
  });
  return { artistId, workId };
}

test('683 候选 P 源两页：页身份逐页为 p0/p1，必要对 peerPageKey 非 null', async (t) => {
  const env = createWaterfallEnv(t);
  const { artistId, workId } = seedCandidate({ env, source: 'P', sourcePid: '7001', postedAt: 100, pages: 2 });

  const pages = env.repository.admittedPagesOf(artistId);
  assert.deepEqual(pages.map((page) => page.pageKey).sort(), ['p0', 'p1']);
  assert.ok(pages.every((page) => page.workId === workId && page.source === 'P' && page.postedAt === 100));

  const ensured = [];
  assert.deepEqual(await admissionWith(env, ensured).similarity({ workId }), { ok: true });
  assert.deepEqual(
    ensured.map((pair) => [pair.pageKey, pair.peerPageKey]),
    [['p0', 'p1']],
    '必要对的页身份必须两端具名，不得出现 peerPageKey=null',
  );
});

test('683 候选 P 源页事实待定：身份不可得 → 准入 ok:false，不回落单页 null 成功', async (t) => {
  const env = createWaterfallEnv(t);
  const { artistId, workId } = seedCandidate({ env, source: 'P', sourcePid: '7201', postedAt: 300, pages: 1 });
  env.db.prepare('DELETE FROM work_version WHERE work_id = ?').run(workId);

  assert.equal(env.repository.admittedPagesOf(artistId), null);
  const ensured = [];
  assert.deepEqual(await admissionWith(env, ensured).similarity({ workId }), { ok: false });
  assert.equal(ensured.length, 0);
});

test('683 候选 Y 源单图帖：单页身份即 null，不被当成身份缺失', async (t) => {
  const env = createWaterfallEnv(t);
  const { artistId, workId } = seedCandidate({ env, source: 'Y', sourcePid: '7301', postedAt: 400 });

  assert.deepEqual(env.repository.admittedPagesOf(artistId), [
    { workId, pageKey: null, postedAt: 400, source: 'Y' },
  ]);
});

test('683 已发布与候选同作品同页：每页一个身份，不重复也不压成 null', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const publishedRound = env.seed.round();
  const candidateRound = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: '7101', postedAt: 100, pages: 2 });
  env.seed.release({ roundId: publishedRound.id, artistId, source: 'P', workId });
  env.crawlRepo.createTask({
    roundId: candidateRound.id,
    artistId,
    tier: 1,
    scope: 'incremental',
    now: env.clock(),
  });
  env.crawlRepo.recordWork({
    roundId: candidateRound.id,
    source: 'P',
    workId,
    artistId,
    releaseState: 'candidate',
    now: env.clock(),
  });

  const pages = env.repository.admittedPagesOf(artistId);
  assert.deepEqual(pages.map((page) => page.pageKey).sort(), ['p0', 'p1']);
  assert.deepEqual(pages.map((page) => page.workId), [workId, workId]);
});

test('683 候选路径消费接口投影：存储行下划线列只在唯一解包点读取', async (t) => {
  const env = createWaterfallEnv(t);
  const reads = trackCandidateRowReads(env);
  const { artistId, workId } = seedCandidate({ env, source: 'P', sourcePid: '7401', postedAt: 500, pages: 2 });

  const pages = env.repository.admittedPagesOf(artistId);
  assert.deepEqual(pages.map((page) => page.pageKey).sort(), ['p0', 'p1']);
  assert.ok(pages.every((page) => page.workId === workId && page.source === 'P' && page.postedAt === 500));
  for (const page of pages) {
    assert.deepEqual(
      Object.keys(page).filter((key) => key.includes('_')),
      [],
      '候选产出不携带抓取存储行下划线键',
    );
  }

  const readsByKey = {};
  for (const key of reads) readsByKey[key] = (readsByKey[key] ?? 0) + 1;
  assert.deepEqual(
    readsByKey,
    { artist_id: 1, work_id: 1 },
    '存储行下划线列只允许在唯一解包点各读一次，域逻辑不得回读下划线列',
  );
});
