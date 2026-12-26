// seq 835 / 549：弱/多候选不得在完整建表核查前过早进入待确认通知；
// 已有明确多个候选条件仍按原裁定（两者均待确认，由用户选择）。
// 裁定（第二阶段 line 47）：继续核查后续未归属作品及建表证据，直到确认没有可建联证据
// 才进入通知栏，禁止过早生成待确认；同一文件夹同时有两个足够证据账号时，两者均待确认。
// 现状核对：wiring/notification-domain.js:44 + notifications/cards.js:79 把 pending 候选
// 立即投影成 A04；createCandidateReads(db).listPending() 只过滤 onlyParticipation，
// 没有任何「完整建表核查完成」的门槛，弱候选一入队即通知。
import test from 'node:test';
import assert from 'node:assert/strict';
import { notificationEnv } from '../notifications/_fixture.js';
import { registerArtist, autoAssociate } from '../../../src/server/identity/binding.js';

const a04 = async (env) => (await env.get('/api/notifications')).cards.filter((card) => card.code === 'A04');

test('835 弱证据候选在完整建表核查前不得立即出 A04 待确认', async (t) => {
  const env = await notificationEnv(t).boot();
  const artistId = registerArtist(env.repo);
  // 自动发现路径只拿到弱证据（无强证据、无建表核查）→ 不得立即通知。
  const queued = autoAssociate(env.repo, { artistId, platform: 'P', accountUid: 'u1' });
  assert.equal(queued.queued, true, '弱证据先入候选队列');
  const cards = await a04(env);
  assert.deepEqual(cards, [], '建表核查完成前不得提前出待确认通知，当前立即出卡');
});

test('835 已有明确多个候选时仍按原裁定全部待确认', async (t) => {
  const env = await notificationEnv(t).boot();
  const artistId = registerArtist(env.repo);
  autoAssociate(env.repo, { artistId, platform: 'P', accountUid: 'u1' });
  autoAssociate(env.repo, { artistId, platform: 'P', accountUid: 'u2' });
  const cards = await a04(env);
  assert.equal(cards.length, 2, '明确多候选须全部进入待确认，由用户选择');
  assert.deepEqual(cards.map((c) => c.target.preview.accountUid).sort(), ['u1', 'u2']);
});

test('835 强证据候选自动绑定，不产生待确认通知', async (t) => {
  const env = await notificationEnv(t).boot();
  const artistId = registerArtist(env.repo);
  const bound = autoAssociate(env.repo, {
    artistId, platform: 'P', accountUid: 'u3', displayName: '强证据画师',
    evidence: [{ kind: 'homepage_link', url: 'https://www.pixiv.net/users/u3' }],
  });
  assert.equal(bound.queued, undefined, '强证据直接绑定');
  assert.deepEqual(await a04(env), [], '已自动绑定不再出待确认');
});
