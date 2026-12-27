// §4 端点枚举与路由层校验（M4 端点 #1—#11）＋ 492(1) 备注编辑保存（黑盒进程版）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { call } from './_fixture.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-m4-routes-' });

test('§4 归属写端点不建（/api/attribution 仅开放只读 GET）', async () => {
  const srv = getServer();
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    const res = await call(srv, '/api/attribution/works/1/ownership', { method, body: {} });
    assert.ok(res.status === 404 || res.status === 405, `${method} 不应存在写端点，实际 ${res.status}`);
  }
  const get = await call(srv, '/api/attribution/works/1/ownership');
  assert.equal(get.status, 200);
});

test('路由层校验：invalid_kind / invalid_subject / invalid_verdict / invalid_id 逐一 400', async () => {
  const srv = getServer();
  let res = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'nope', subjectKey: '1' } });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'invalid_kind');
  res = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: ' ' } });
  assert.equal(res.body.error, 'invalid_subject');
  res = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '1' } });
  const itemId = res.body.item.id;
  res = await call(srv, `/api/review/items/${itemId}/decision`, { method: 'POST', body: { verdict: 'approve_now' } });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'invalid_verdict');
  res = await call(srv, '/api/review/items/abc', { method: 'PATCH', body: { note: 'x' } });
  assert.equal(res.status, 400);
  res = await call(srv, '/api/review/decisions/999/undo', { method: 'POST' });
  assert.equal(res.status, 404);
});

test('492 plan(1) 备注编辑与保存（与结论分离，PATCH 即存）', async () => {
  const srv = getServer();
  const { body } = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '101' } });
  const res = await call(srv, `/api/review/items/${body.item.id}`, { method: 'PATCH', body: { note: '先留个备注' } });
  assert.equal(res.status, 200);
  assert.equal(res.body.item.note, '先留个备注');
  const list = await call(srv, '/api/review/items?subject=101');
  assert.equal(list.body.items[0].item.note, '先留个备注');
});

test('#1 列表过滤与计数：status/kind/subject 精确过滤，不猜测匹配', async () => {
  const srv = getServer();
  await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '21' } });
  await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'artist_label', subjectKey: '22' } });
  const all = await call(srv, '/api/review/items');
  assert.ok(all.body.items.length >= 2);
  assert.equal(all.body.counts.total, all.body.items.length);
  const byKind = await call(srv, '/api/review/items?kind=work_owner_pending');
  assert.ok(byKind.body.items.every((e) => e.item.kind === 'work_owner_pending'));
  const bySubject = await call(srv, '/api/review/items?subject=22');
  assert.equal(bySubject.body.items[0].item.kind, 'artist_label');
  assert.equal(bySubject.body.items[0].latestDecision, null);
});
