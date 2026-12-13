// seq 1053 (G29) 与 A04（seq 1046 服务端半区）：DPY 失败目标与绑定候选取自两域真实只读面。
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

test('B08-1046 弱证据候选出 A04 卡，确认后消失', async (t) => {
  const env = await notificationEnv(t).boot();
  const artistId = registerArtist(env.repo);
  const { candidateId } = autoAssociate(env.repo, { artistId, platform: 'P', accountUid: 'u1' });
  const [card] = await codesOf(env, 'A04');
  assert.deepEqual([card.zone, card.target], ['normal', {
    kind: 'binding-candidate', id: candidateId,
    preview: { artistId, artistName: null, platform: 'P', accountUid: 'u1', displayName: '' },
  }]);
  confirmCandidate(env.repo, candidateId);
  assert.deepEqual(await codesOf(env, 'A04'), []);
});

test('1053 A15 使用当前画师名并保留平台', async (t) => {
  const env = await notificationEnv(t).boot();
  const artistId = registerArtist(env.repo);
  env.repo.setCurrentName(artistId, '画师乙', 'manual');
  compute(env, artistId, 'failed');
  assert.equal(subjectOf((await codesOf(env, 'A15'))[0]), '画师乙 · P');
});
