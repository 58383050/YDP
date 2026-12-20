// seq 1053 (G29) 与 A04（seq 1046 服务端半区）：DPY 失败目标与绑定候选取自两域真实只读面。
// A04 时机（第二阶段裁定第 47 行）：弱证据候选在完整建表核查完成前不得提前通知；
// 已明确的多候选仍全部待确认（由用户选择）；强证据自动绑定不出待确认；
// 人工确认候选后该卡消失。
import { subjectOf } from '../../../src/web/shell/notification-text.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerArtist, autoAssociate, confirmCandidate } from '../../../src/server/identity/binding.js';
import { notificationEnv } from './_fixture.js';

const codesOf = async (env, code) => (await env.get('/api/notifications')).cards.filter((card) => card.code === code);

function compute(env, artistId, status, retryOf = null) {
  const { computationId } = env.dpyRepository.startComputation({ targets: [{ artistId, platform: 'P' }], retryOf });
  env.dpyRepository.settleTarget({ computationId, artistId, platform: 'P', status });
  return computationId;
}

test('B08-1053 DPY 部分失败出 A15 重要卡，跨重启保留；同序重试成功后消失', async (t) => {
  const env = notificationEnv(t);
  const first = await env.boot();
  const artistId = registerArtist(first.repo);
  assert.deepEqual(await codesOf(first, 'A15'), []);
  const failed = compute(first, artistId, 'partial');
  first.db.close();

  const second = await env.boot();
  const [card] = await codesOf(second, 'A15');
  assert.deepEqual([card.zone, card.key, card.state], ['important', `A15:${artistId}|P`, 'partial']);
  compute(second, artistId, 'completed', failed);
  assert.deepEqual(await codesOf(second, 'A15'), []);
});

test('B08-1053 更新决定取代旧失败；画师移除后不再提示', async (t) => {
  const env = await notificationEnv(t).boot();
  const artistId = registerArtist(env.repo);
  compute(env, artistId, 'failed');
  compute(env, artistId, 'completed');
  assert.deepEqual(await codesOf(env, 'A15'), []);
  compute(env, artistId, 'failed');
  assert.equal((await codesOf(env, 'A15')).length, 1);
  env.repo.clearForArtist(artistId);
  assert.deepEqual(await codesOf(env, 'A15'), []);
});

// 裁定第 47 行：继续核查后续未归属作品及建表证据，确认没有可建联证据才进入通知栏，
// 禁止过早生成待确认。现状（红）：binding.js:242 queueCandidate 只入队、无「核查完成」标记；
// candidate-reads.js:35 listPending 仅过滤 onlyParticipation；wiring/notification-domain.js:44
// 把 pending 直接投影成 A04，cards.js:79 落卡。弱证据入队即出卡，违背该行。
test('B08-1046 弱证据候选在完整建表核查完成前不出 A04 卡', async (t) => {
  const env = await notificationEnv(t).boot();
  const artistId = registerArtist(env.repo);
  const queued = autoAssociate(env.repo, { artistId, platform: 'P', accountUid: 'u1' });
  assert.equal(queued.queued, true, '弱证据仍须入候选队列，不得丢弃');
  assert.deepEqual(await codesOf(env, 'A04'), [], '建表核查完成前不得提前出待确认通知');
});

// 保留原有效行为：已明确的多候选全部待确认，用户确认后对应卡消失。
test('B08-1046 明确多候选全部出 A04 卡，逐一确认后消失', async (t) => {
  const env = await notificationEnv(t).boot();
  const artistId = registerArtist(env.repo);
  const first = autoAssociate(env.repo, { artistId, platform: 'P', accountUid: 'u1' });
  const second = autoAssociate(env.repo, { artistId, platform: 'P', accountUid: 'u2' });
  const cards = await codesOf(env, 'A04');
  assert.deepEqual(cards.map((card) => card.target.id), [first.candidateId, second.candidateId]);
  assert.deepEqual(cards[0].target.preview, {
    artistId, artistName: null, platform: 'P', accountUid: 'u1', displayName: '',
  });
  assert.equal(cards[0].zone, 'normal');

  confirmCandidate(env.repo, first.candidateId);
  assert.deepEqual((await codesOf(env, 'A04')).map((card) => card.target.id), [second.candidateId]);
  confirmCandidate(env.repo, second.candidateId);
  assert.deepEqual(await codesOf(env, 'A04'), []);
});

// 保留原有效行为：强证据自动绑定，不产生待确认通知。
test('B08-1046 强证据自动绑定不出 A04 卡', async (t) => {
  const env = await notificationEnv(t).boot();
  const artistId = registerArtist(env.repo);
  const bound = autoAssociate(env.repo, {
    artistId, platform: 'P', accountUid: 'u3', displayName: '强证据画师',
    evidence: [{ kind: 'homepage_link', url: 'https://www.pixiv.net/users/u3' }],
  });
  assert.equal(bound.queued, undefined, '强证据直接写绑定');
  assert.deepEqual(await codesOf(env, 'A04'), []);
});

test('1053 A15 使用当前画师名并保留平台', async (t) => {
  const env = await notificationEnv(t).boot();
  const artistId = registerArtist(env.repo);
  env.repo.setCurrentName(artistId, '画师乙', 'manual');
  compute(env, artistId, 'failed');
  assert.equal(subjectOf((await codesOf(env, 'A15'))[0]), '画师乙 · P');
});
