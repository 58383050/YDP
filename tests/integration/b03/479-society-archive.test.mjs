// 479 / G-CAND-500：可信社团归属作品的归档目标只有社团文件夹；参与画师作品视图仍包含该作品，
// 两处引用同一可信作品身份、只落盘一次。社团标签不能反向推断成员关系（不在此读面推断）。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createWaterfallEnv, waterfallRoutesOf } from '../waterfall/_waterfall-fixture.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';
import { downloadIntegrationFixture } from '../download/_fixture.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { applyOwnerDecision, createAttributionFacts } from '../../../src/server/attribution/ownership.js';

function seedSocietyWork(env, { uploader, pid, societyName = '示例/社团' }) {
  const society = env.identityRepo.createSociety({
    name: societyName,
    sourceUrl: null,
    evidence: [],
    status: 'confirmed',
  });
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: `Y-${pid}`, postedAt: '2024-01-01T00:00:00Z' });
  env.db
    .prepare(
      "INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'P', ?, 'available', '2024-02-01T00:00:00Z')",
    )
    .run(workId, String(pid));
  env.seed.release({ roundId: round.id, artistId: uploader, source: 'Y', workId });
  return { society, workId };
}

test('479 可信社团作品：参与画师作品视图包含该作品（对 473 的局部后发覆盖）', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const uploader = env.seed.artist();
  const participant = env.seed.artist();
  const { society, workId } = seedSocietyWork(env, { uploader, pid: 2001 });
  applyOwnerDecision(env.attributionRepo, {
    pid: 2001,
    addParticipants: [uploader, participant],
    setArchiveSociety: society.id,
  });

  const cards = env.repository.cardsOf(participant);
  assert.equal(cards.length, 1);
  assert.equal(cards[0].workId, workId, '参与画师视图可展示该可信社团作品');
  assert.equal(cards[0].association, false, '社团覆盖下是正常展示卡，不是参与关联卡');
  // 同一作品身份仍只有一条归属行，不因多视图复制。
  assert.equal(env.attributionRepo.getAttribution(2001).archiveSocietyId, society.id);
});

test('479 归档目标：可信社团归属→唯一社团文件夹；不可信/未命名→不猜测', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const uploader = env.seed.artist();
  const { society, workId } = seedSocietyWork(env, { uploader, pid: 2002 });
  applyOwnerDecision(env.attributionRepo, { pid: 2002, setArchiveSociety: society.id });
  const facts = createAttributionFacts({
    attributionRepo: env.attributionRepo,
    identityRepo: env.identityRepo,
  });
  const card = env.repository.cardsOf(uploader).find((entry) => entry.workId === workId);
  assert.equal(facts.archiveFolderOfCard(card), '示例_社团');

  // 无可信社团归属：沿用画师目录（null＝调用方回退），不猜测。
  const plainRound = env.seed.round();
  const plainWork = env.seed.work({ source: 'Y', sourcePid: 'Y-plain' });
  env.seed.release({ roundId: plainRound.id, artistId: uploader, source: 'Y', workId: plainWork });
  const plainCard = env.repository.cardsOf(uploader).find((entry) => entry.workId === plainWork);
  assert.equal(facts.archiveFolderOfCard(plainCard), null);
});

test('479 下载链：真实请求按社团文件夹落盘（不复制到画师目录）', async (t) => {
  let facts = null;
  const fx = downloadIntegrationFixture(t, {
    archiveFolderOf: (card) => facts?.archiveFolderOfCard(card) ?? null,
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '2003',
      url: 'https://i.pximg.net/img-original/img/2024/01/01/00/00/00/2003_p0.jpg',
      tags: [],
    }),
  });
  const attributionRepo = createAttributionRepository(fx.db);
  const identityRepo = createIdentityRepository(fx.db);
  const society = identityRepo.createSociety({
    name: '示例/社团',
    sourceUrl: null,
    evidence: [],
    status: 'confirmed',
  });
  applyOwnerDecision(attributionRepo, { pid: 2003, setArchiveSociety: society.id });
  facts = createAttributionFacts({ attributionRepo, identityRepo });

  const result = await fx.service.requestCard({
    workId: 7,
    pageKey: null,
    tier: null,
    angle: 0,
    sources: [{ source: 'P', sourcePid: '2003' }],
  });
  assert.equal(result.accepted, true);
  assert.equal(result.task.target_rel_path.split('/')[0], '示例_社团');
});

test('479 无社团归属的同一请求仍落画师目录（不改变既有命名）', async (t) => {
  let facts = null;
  const fx = downloadIntegrationFixture(t, {
    archiveFolderOf: (card) => facts?.archiveFolderOfCard(card) ?? null,
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '2004',
      url: 'https://i.pximg.net/img-original/img/2024/01/01/00/00/00/2004_p0.jpg',
      tags: [],
    }),
  });
  const attributionRepo = createAttributionRepository(fx.db);
  const identityRepo = createIdentityRepository(fx.db);
  facts = createAttributionFacts({ attributionRepo, identityRepo });
  // 归档目标解析器注入（与生产同一函数）；无归属行→null→画师目录。
  const result = await fx.service.requestCard({
    workId: 8,
    pageKey: null,
    tier: null,
    angle: 0,
    sources: [{ source: 'P', sourcePid: '2004' }],
  });
  assert.equal(result.accepted, true);
  assert.equal(facts.archiveFolderOfCard({ sources: [{ source: 'P', sourcePid: '2004' }] }), null);
  assert.equal(result.task.target_rel_path.split('/')[0], '画师甲');
});

test('479/F-04 可信社团的 Y 作品（无 P 行）：归档进社团目录，参与画师与社团视图同引一件', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const uploader = env.seed.artist();
  const participant = env.seed.artist();
  const society = env.identityRepo.createSociety({
    name: '示例/社团',
    sourceUrl: null,
    evidence: [],
    status: 'confirmed',
  });
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: '9123', postedAt: '2024-01-01T00:00:00Z' });
  env.seed.release({ roundId: round.id, artistId: uploader, source: 'Y', workId });
  // 归属行以 pid 2004 为键、yid=9123 指回该 Y 作品；本作品没有 P 来源行。
  applyOwnerDecision(env.attributionRepo, {
    pid: 2004,
    setYid: '9123',
    setArchiveSociety: society.id,
    addParticipants: [uploader, participant],
  });
  const facts = createAttributionFacts({ attributionRepo: env.attributionRepo, identityRepo: env.identityRepo });
  const card = env.repository.cardsOf(uploader).find((entry) => entry.workId === workId);
  assert.ok(card, '原 Y 作品仍在瀑布流');
  assert.equal(facts.archiveFolderOfCard(card), '示例_社团', '归档目标只按社团文件夹（无 P 行也成立）');
  const participantCards = env.repository.cardsOf(participant);
  assert.equal(participantCards.length, 1, '参与画师视图包含该可信社团作品');
  assert.equal(participantCards[0].workId, workId);
  assert.equal(participantCards[0].association, false, '可信社团覆盖下是正常展示卡');
  const societyCards = env.repository.cardsOf({ societyId: society.id });
  assert.equal(societyCards.length, 1, '独立社团视图展示同一作品');
  assert.equal(societyCards[0].workId, workId, '两处引用同一可信作品身份');
});

test('479/F-04 独立社团视图按社团 ID 取作品：社团 1、上传画师 2、参与画师 3 互不混用', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  // 社团先建＝id 1；两个画师随后建档＝2、3（与审核反例同一 ID 空间）。
  const society = env.identityRepo.createSociety({
    name: '示例/社团',
    sourceUrl: null,
    evidence: [],
    status: 'confirmed',
  });
  // 画师表与社团表各自自增：先建一个占位画师，使上传画师/参与画师与社团 ID 错开。
  env.seed.artist();
  const uploader = env.seed.artist();
  const participant = env.seed.artist();
  assert.notEqual(society.id, uploader, '社团 ID 不得与上传画师 ID 相同');
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: '9125', postedAt: '2024-01-01T00:00:00Z' });
  env.seed.release({ roundId: round.id, artistId: uploader, source: 'Y', workId });
  applyOwnerDecision(env.attributionRepo, {
    pid: 2006,
    setYid: '9125',
    setArchiveSociety: society.id,
    addParticipants: [uploader, participant],
  });

  const participantCards = env.repository.cardsOf(participant);
  assert.equal(participantCards.length, 1, '参与画师视图包含该作品');
  assert.equal(participantCards[0].workId, workId);

  // 社团视图必须按社团 ID 查归属，不能把社团 ID 当画师 ID 查“参与作品”。
  const societyCards = env.repository.cardsOf({ societyId: society.id });
  assert.equal(societyCards.length, 1, '独立社团视图按社团 ID 出该作品');
  assert.equal(societyCards[0].workId, workId);

  // 反向：用社团 ID 当画师范围不得命中（两套 ID 空间不混用）。
  assert.deepEqual(env.repository.cardsOf(society.id), [], '社团 ID 不能当画师范围使用');
});

test('479/F-04 独立社团作品视图走真实端点：GET /api/waterfall?societyId 出同一作品', async (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const uploader = env.seed.artist();
  const society = env.identityRepo.createSociety({
    name: '示例/社团',
    sourceUrl: null,
    evidence: [],
    status: 'confirmed',
  });
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: '9124', postedAt: '2024-01-01T00:00:00Z' });
  env.seed.release({ roundId: round.id, artistId: uploader, source: 'Y', workId });
  applyOwnerDecision(env.attributionRepo, {
    pid: 2005,
    setYid: '9124',
    setArchiveSociety: society.id,
    addParticipants: [uploader],
  });

  const server = http.createServer(createHandler({
    routes: [...waterfallRoutesOf(env, { spawn: () => {} })],
    staticRoot: env.dir,
  }));
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const res = await fetch(`http://127.0.0.1:${port}/api/waterfall?societyId=${society.id}`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body.items.map((card) => card.workId), [workId], '社团视图只出该社团的可信作品');
  // 与画师视图冲突的入参如实拒绝（不猜范围）。
  const bad = await fetch(`http://127.0.0.1:${port}/api/waterfall?societyId=${society.id}&artistId=${uploader}`);
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).error, 'ambiguous_scope');
});
