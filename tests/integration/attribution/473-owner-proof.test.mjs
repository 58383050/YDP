import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { call, registerArtist, getItem, getAttribution } from './_fixture.js';
import { receive, decide } from './_decide-helpers.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-m4-473-' });

test('473 参与者记录不足以确认主作者，须追加真实证据', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const mainArtistId = registerArtist(db);
  const receiveWork = (evidence) => receive(srv, 'work_owner_pending', '71001', { evidence, participants: [mainArtistId] });
  const { item } = await receiveWork([]);
  const confirm = () => decide(srv, item.id, { verdict: 'confirm', payload: { mainArtistId } });
  assert.equal((await confirm()).status, 400);
  assert.equal(getItem(db, item.id).status, 'open');
  assert.equal(getAttribution(db, 71001), null);
  await receiveWork([{ type: 'source', authorUid: ' ' }]);
  assert.equal((await confirm()).status, 400);
  await receiveWork([{ type: 'coop', authorUid: 'abc' }]);
  assert.equal((await confirm()).status, 200);
});

test('143 读面只给独立身份事项附加明确的平台账号，作品不映射', async () => {
  const srv = getServer();
  for (const [kind, subjectKey, expected] of [
    ['account_ownership', 'p:91', { platform: 'p', accountUid: '91' }],
    ['artist_label', 'u-d-tag', { platform: 'd', accountUid: 'tag' }],
    ['work_owner_pending', 'p:91', null],
  ]) {
    const { item } = await receive(srv, kind, subjectKey);
    const { body } = await call(srv, '/api/review/items?status=open');
    assert.deepEqual(body.items.find((view) => view.item.id === item.id).identityAccount, expected);
  }
});
