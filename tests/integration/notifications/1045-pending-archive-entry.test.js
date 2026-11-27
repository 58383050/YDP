// seq 1045 服务端半区（计数归 M2）：A03 单卡、集中清单、归档决定成功后发布 identity-changed。
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerArtist, writeBinding, autoAssociate } from '../../../src/server/identity/binding.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { notificationEnv } from './_fixture.js';

test('B08-1045 待归档账号汇总一卡；清单列真实账号；确认归档后递减', async (t) => {
  const { repo, get } = await notificationEnv(t).boot();
  const published = [];
  const identity = createIdentityRoutes({ repo, publish: (detail) => published.push(detail) });
  const call = (method, path, input) => identity.find((r) => r.method === method && r.path === path).handler(input);

  const ids = ['u1', 'u2'].map((accountUid) => {
    const artistId = registerArtist(repo);
    return writeBinding(repo, { artistId, platform: 'P', accountUid, displayName: accountUid }).account.id;
  });
  for (const id of ids) call('PATCH', '/api/accounts/:id', { params: { id }, body: { status: 'pending_archive' } });
  assert.equal(published.length, 2);

  const [card] = (await get('/api/notifications')).cards;
  assert.deepEqual([card.code, card.count], ['A03', 2]);
  const { items } = await get('/api/notifications/pending-archives');
  assert.deepEqual(
    items.map((item) => [item.accountId, item.platform, item.accountUid, item.displayName]),
    [[ids[0], 'P', 'u1', 'u1'], [ids[1], 'P', 'u2', 'u2']],
  );

  // 未显式确认不归档，也不发布。
  assert.throws(() => call('PATCH', '/api/accounts/:id', { params: { id: ids[0] }, body: { status: 'archived' } }));
  assert.equal(published.length, 2);
  call('PATCH', '/api/accounts/:id', { params: { id: ids[0] }, body: { status: 'archived', confirmArchive: true } });
  assert.equal(published.length, 3);
  assert.equal((await get('/api/notifications')).cards[0].count, 1);

  // 改显示名不是待办变化。
  call('PATCH', '/api/accounts/:id', { params: { id: ids[1] }, body: { displayName: '改名' } });
  assert.equal(published.length, 3);
});

test('B08-1046 绑定候选确认与否认成功后发布，失败不发布', async (t) => {
  const { repo } = await notificationEnv(t).boot();
  const published = [];
  const identity = createIdentityRoutes({ repo, publish: (detail) => published.push(detail) });
  const call = (path, id) => identity.find((r) => r.path === path).handler({ params: { id }, body: {} });
  const artistId = registerArtist(repo);
  const queued = ['u1', 'u2'].map(
    (accountUid) => autoAssociate(repo, { artistId, platform: 'P', accountUid }).candidateId,
  );
  call('/api/binding-candidates/:id/confirm', queued[0]);
  call('/api/binding-candidates/:id/deny', queued[1]);
  assert.equal(published.length, 2);
  assert.throws(() => call('/api/binding-candidates/:id/confirm', queued[0]));
  assert.equal(published.length, 2);
});
