// seq 1045 服务端半区（黑盒进程版）：A03 单卡、集中清单、归档决定成功后经 SSE 发布 identity-changed。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startNotificationServer, insertArtist, insertAccount, insertCandidate, getNotifications } from './_blackbox.js';

test('B08-1045 待归档账号汇总一卡；清单列真实账号；确认归档后递减', async (t) => {
  const srv = await startNotificationServer(t);
  const db = srv.openDb();
  const sse = await srv.openSse('/api/artist-panel/stream');

  const ids = ['u1', 'u2'].map((accountUid) => {
    const artistId = insertArtist(db);
    return insertAccount(db, { artistId, platform: 'P', accountUid, displayName: accountUid });
  });
  for (const id of ids) {
    const res = await srv.request('PATCH', `/api/accounts/${id}`, { status: 'pending_archive' });
    assert.equal(res.status, 200);
  }
  await sse.waitEvent((e) => e.event === 'identity-changed', 5000);
  const idCountAfterPend = () => sse.events.filter((e) => e.event === 'identity-changed').length;
  await new Promise((r) => setTimeout(r, 80));
  const afterPend = idCountAfterPend();
  assert.ok(afterPend >= 2);

  const [card] = (await getNotifications(srv)).cards;
  assert.deepEqual([card.code, card.count], ['A03', 2]);
  const pendingRes = await srv.request('GET', '/api/notifications/pending-archives');
  assert.equal(pendingRes.status, 200);
  assert.deepEqual(
    pendingRes.body.items.map((item) => [item.accountId, item.platform, item.accountUid, item.displayName]),
    [[ids[0], 'P', 'u1', 'u1'], [ids[1], 'P', 'u2', 'u2']],
  );

  // 未显式确认不归档，也不发布 identity-changed。
  const denied = await srv.request('PATCH', `/api/accounts/${ids[0]}`, { status: 'archived' });
  assert.ok(denied.status >= 400);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(idCountAfterPend(), afterPend);

  const confirmed = await srv.request('PATCH', `/api/accounts/${ids[0]}`, { status: 'archived', confirmArchive: true });
  assert.equal(confirmed.status, 200);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(idCountAfterPend(), afterPend + 1);
  assert.equal((await getNotifications(srv)).cards[0].count, 1);

  // 改显示名不是待办变化。
  const renamed = await srv.request('PATCH', `/api/accounts/${ids[1]}`, { displayName: '改名' });
  assert.equal(renamed.status, 200);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(idCountAfterPend(), afterPend + 1);
  sse.close();
});

test('B08-1046 绑定候选确认与否认成功后发布，失败不发布', async (t) => {
  const srv = await startNotificationServer(t);
  const db = srv.openDb();
  const sse = await srv.openSse('/api/artist-panel/stream');
  const artistId = insertArtist(db);
  const queued = ['u1', 'u2'].map((accountUid) => insertCandidate(db, { artistId, platform: 'P', accountUid }));

  const c1 = await srv.request('POST', `/api/binding-candidates/${queued[0]}/confirm`, {});
  assert.equal(c1.status, 200);
  const c2 = await srv.request('POST', `/api/binding-candidates/${queued[1]}/deny`, {});
  assert.equal(c2.status, 200);
  await sse.waitEvent(() => sse.events.filter((e) => e.event === 'identity-changed').length >= 2, 5000);
  const countAfterTwo = sse.events.filter((e) => e.event === 'identity-changed').length;

  const again = await srv.request('POST', `/api/binding-candidates/${queued[0]}/confirm`, {});
  assert.ok(again.status >= 400);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(sse.events.filter((e) => e.event === 'identity-changed').length, countAfterTwo);
  sse.close();
});
