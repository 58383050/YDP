import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from './_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { receive, decide } from './_decide-helpers.js';


test('473 参与者记录不足以确认主作者，须追加真实证据', async t => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const mainArtistId = registerArtist(identityRepo);
  const receiveWork = evidence => receive(base, 'work_owner_pending', '71001', { evidence, participants: [mainArtistId] });
  const { item } = await receiveWork([]);
  const confirm = () => decide(base, item.id, { verdict: 'confirm', payload: { mainArtistId } });
  assert.equal((await confirm()).status, 400);
  assert.equal(attributionRepo.getItem(item.id).status, 'open');
  assert.equal(attributionRepo.getAttribution(71001), null);
  await receiveWork([{ type: 'source', authorUid: ' ' }]);
  assert.equal((await confirm()).status, 400);
  await receiveWork([{ type: 'coop', authorUid: 'abc' }]);
  assert.equal((await confirm()).status, 200);
});

test('143 读面只给独立身份事项附加明确的平台账号，作品不映射', async t => {
  const { routes } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  for (const [kind, subjectKey, expected] of [
    ['account_ownership', 'p:91', { platform: 'p', accountUid: '91' }],
    ['artist_label', 'u-d-tag', { platform: 'd', accountUid: 'tag' }],
    ['work_owner_pending', 'p:91', null],
  ]) {
    const { item } = await receive(base, kind, subjectKey);
    const { body } = await call(base, '/api/review/items?status=open');
    assert.deepEqual(body.items.find(view => view.item.id === item.id).identityAccount, expected);
  }
});
