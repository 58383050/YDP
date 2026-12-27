// seq 835 / 539 / 540 / 472：合作作品链接的署名顺位与个人确认队列。
// 裁定（第二阶段）：合作作品链接展示「第一顺位个人最高、社团第二、其他个人按署名顺序」；
// 自动绑定只认第一顺位个人作者，非首位参与署名不构成独立自动绑定证据；
// 社团是独立身份，只作为可勾选导入项展示，不进入个人 binding_candidate 队列。
// 本文件锁「首位个人最高、社团第二、其余按署名顺序」及社团不误绑个人的展示/队列契约。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identifyApp } from '../../unit/b12/_835-platform.js';
import { registerArtist } from '../../../src/server/identity/binding.js';

async function postRaw(base, body) {
  const res = await fetch(`${base}/api/identify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

async function post(base, body) {
  return (await postRaw(base, body)).body;
}

// 署名顺序：first(artist) → circle(circle) → second(artist)。
// 第一顺位个人＝first；社团第二；其余按署名顺序＝second。
const COOP = {
  yTags: { 777: { first: 'artist', circle: 'circle', second: 'artist' } },
  yArtists: {
    first: { id: 501, name: 'first' },
    second: { id: 502, name: 'second' },
  },
};

test('835 coop work link ranks first personal author above circle and later signers', async (t) => {
  const { base } = await identifyApp(t, { data: COOP });
  const result = await post(base, { url: 'https://yande.re/post/show/777' });
  assert.equal(result.outcome, 'ok');
  assert.ok(result.candidates.every((c) => c.queued === undefined && c.candidateId === undefined),
    'candidate search must not create personal queue entries before selection');
  const ordered = result.candidates.map((c) => c.accountUid);
  // 第一顺位个人作者必须排在首位（最高优先）。
  assert.equal(ordered[0], '501', `first personal author must rank first, got ${JSON.stringify(ordered)}`);
  // 社团作为第二顺位出现，且排序值与展示顺序一致。
  assert.equal(ordered[1], 'circle', `society must rank second, got ${JSON.stringify(ordered)}`);
  const ranks = result.candidates.map((c) => c.rank);
  assert.ok(ranks.every((rank, i) => i === 0 || rank > ranks[i - 1]),
    `ranks must increase with signature order, got ${JSON.stringify(ranks)}`);
  // 其余个人作者按署名顺序排在社团之后。
  assert.equal(ordered[ordered.length - 1], '502');
  assert.ok(result.candidates[1].evidence.some((item) => item.kind === 'circle_tag'));
});

test('835 coop work link queues real personal authors, never auto-binds, circle stays independent', async (t) => {
  const { base, repo } = await identifyApp(t, { data: COOP });
  const artistId = registerArtist(repo);
  const result = await post(base, { url: 'https://yande.re/post/show/777', artistId });
  assert.equal(result.outcome, 'ok');
  assert.deepEqual(result.candidates.map((c) => c.accountUid), ['501', 'circle', '502']);
  // 所有个人候选都只是待确认（weak），不得自动写绑定。
  assert.deepEqual(repo.listAccounts(artistId), [], 'coop link must not auto-bind any author');

  // 社团是独立展示/勾选导入项，不是某个个人画师的待确认账号。
  const circle = result.candidates.find((c) => c.accountUid === 'circle');
  assert.ok(circle.rank > result.candidates[0].rank && circle.rank < result.candidates[2].rank);
  assert.equal(circle.queued, undefined, 'society must stay out of the personal confirmation queue');
  assert.equal(circle.candidateId, undefined, 'society must not create a personal binding candidate');
  assert.ok(circle.evidence.some((item) => item.kind === 'circle_tag'));

  // 只有真实个人作者进入个人待确认队列，且两个个人候选都保留。
  const personal = result.candidates.filter((c) => c.accountUid !== 'circle');
  assert.deepEqual(personal.map((c) => [c.accountUid, c.queued]), [['501', true], ['502', true]]);
  assert.ok(personal.every((c) => Number.isInteger(c.candidateId) && c.candidateId > 0));
  const pending = repo.listArtistCandidates(artistId);
  assert.deepEqual(pending.map((c) => [c.platform, c.account_uid, c.status]),
    [['Y', '501', 'pending'], ['Y', '502', 'pending']]);
  assert.equal(result.candidates[0].accountUid, '501', 'default owner candidate is the first personal author');

  // 识别本身不得写个人账号或凭空建社团。
  assert.deepEqual(repo.listAllAccounts(), []);
  assert.deepEqual(repo.listSocieties(), []);
  assert.equal(repo.listArtists().length, 1, 'identification must not create extra artists');

  // 重复识别幂等：不新增/重置个人候选，社团仍无个人 candidate。
  const again = await post(base, { url: 'https://yande.re/post/show/777', artistId });
  assert.deepEqual(again.candidates.map((c) => [c.accountUid, c.queued, c.candidateId]), [
    ['501', true, pending[0].id],
    ['circle', undefined, undefined],
    ['502', true, pending[1].id],
  ]);
  assert.deepEqual(repo.listArtistCandidates(artistId).map((c) => c.id), pending.map((c) => c.id));
});

test('835 circle credit cannot be imported as a personal account of the coop target', async (t) => {
  const { base, repo } = await identifyApp(t, { data: COOP });
  const artistId = registerArtist(repo);
  const result = await postRaw(base, {
    url: 'https://yande.re/post/show/777',
    artistId,
    selection: { platform: 'Y', tag: 'circle', uid: 'circle' },
  });
  assert.equal(result.status, 409);
  assert.equal(result.body.error, '社团与个人须分别建档，请为社团单独导入');
  assert.deepEqual(repo.listAccounts(artistId), []);
  assert.deepEqual(repo.listArtistCandidates(artistId), []);
  assert.deepEqual(repo.listSocieties(), []);
  assert.equal(repo.listArtists().length, 1, 'failed circle import must not create an artist');
});
