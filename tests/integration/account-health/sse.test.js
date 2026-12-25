// M3 SSE 事件黑盒集成测试：经真实服务进程 GET /api/artist-panel/stream 订阅，
// 通过真实写端点 POST /api/accounts/:id/action 触发 panel-changed 事件广播。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

test('SR-M3-B13 & 145/172 GET /api/artist-panel/stream：panel-changed 经真实进程 SSE 广播且不推全量', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const accRes = await srv.request('POST', '/api/accounts', {
    artistId, platform: 'p', accountUid: 'sse-uid-1', displayName: 'SSE画师',
  });
  assert.equal(accRes.status, 200);
  const accountId = accRes.body.account.id;

  const res = await fetch(`${srv.baseUrl}/api/artist-panel/stream`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') ?? '', /text\/event-stream/);
  res.body.cancel().catch(() => {});

  const sse = await srv.openSse('/api/artist-panel/stream');
  const actionRes = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'disable' });
  assert.equal(actionRes.status, 200);
  assert.equal(actionRes.body.applied, true);

  const ev = await sse.waitEvent(
    (e) => e.event === 'panel-changed' && e.data?.kind === 'account-health' && e.data?.accountId === accountId,
    5000,
  );
  assert.equal(ev.data.change, 'disable');
  assert.equal(typeof ev.data.at, 'number');
  assert.doesNotMatch(ev.raw, /"artists"|"faults":\[/);

  const normalRes = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  assert.equal(normalRes.status, 200);
  assert.equal(normalRes.body.applied, true);
  const ev2 = await sse.waitEvent(
    (e) => e.event === 'panel-changed' && e.data?.accountId === accountId && e.data?.change === 'normal',
    5000,
  );
  assert.equal(ev2.data.kind, 'account-health');
  sse.close();
});

test('§5.2 无 SSE 订阅者时写操作正常成功不抛错', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const accRes = await srv.request('POST', '/api/accounts', {
    artistId, platform: 'p', accountUid: 'sse-uid-2', displayName: 'NoSub',
  });
  assert.equal(accRes.status, 200);
  const res = await srv.request('POST', `/api/accounts/${accRes.body.account.id}/action`, { action: 'disable' });
  assert.equal(res.status, 200);
  assert.equal(res.body.applied, true);
});
