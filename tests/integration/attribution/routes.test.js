// §4 端点枚举与路由层校验（M4 端点 #1—#11）＋ 492(1) 备注编辑保存。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from './_fixture.js';

test('§4 端点恰为本批 13 条（路径与方法逐一登记，不建归属写端点）', async (t) => {
  const { routes } = attributionServerFixture(t);
  const mine = routes.filter((r) => r.path.startsWith('/api/review') || r.path.startsWith('/api/ai-proposals') || r.path.startsWith('/api/societies') || r.path.startsWith('/api/attribution'));
  const expected = [
    ['GET', '/api/review/items'],
    ['POST', '/api/review/items'],
    ['PATCH', '/api/review/items/:id'],
    ['POST', '/api/review/items/:id/note-undo'],
    ['GET', '/api/attribution/works/:pid/ownership'],
    ['POST', '/api/review/items/:id/decision'],
    ['POST', '/api/review/decisions/:id/undo'],
    ['POST', '/api/ai-proposals'],
    ['POST', '/api/ai-proposals/:id/:verdict'],
    ['GET', '/api/review/records/export'],
    ['POST', '/api/review/records/import'],
    ['POST', '/api/societies'],
    ['POST', '/api/societies/:id/relations'],
  ];
  for (const [method, p] of expected) {
    assert.equal(mine.some((r) => r.method === method && r.path === p), true, `${method} ${p}`);
  }
  assert.equal(mine.length, expected.length);
  // §9.2 差异登记 2：归属写端点仍不建（归属变更唯一路径＝decision 端点）；
  // /api/attribution 下只允许只读 GET（484 生效归属读面）。
  assert.equal(
    routes.some((r) => r.path.startsWith('/api/attribution') && r.method !== 'GET'),
    false,
  );
});

test('路由层校验：invalid_kind / invalid_subject / invalid_verdict / invalid_id 逐一 400', async (t) => {
  const { routes } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  let res = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'nope', subjectKey: '1' } });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'invalid_kind');
  res = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: ' ' } });
  assert.equal(res.body.error, 'invalid_subject');
  res = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '1' } });
  const itemId = res.body.item.id;
  res = await call(base, `/api/review/items/${itemId}/decision`, { method: 'POST', body: { verdict: 'approve_now' } });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'invalid_verdict');
  res = await call(base, '/api/review/items/abc', { method: 'PATCH', body: { note: 'x' } });
  assert.equal(res.status, 400);
  res = await call(base, '/api/review/decisions/999/undo', { method: 'POST' });
  assert.equal(res.status, 404);
});

test('492 plan(1) 备注编辑与保存（与结论分离，PATCH 即存）', async (t) => {
  const { routes } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { body } = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '1' } });
  const res = await call(base, `/api/review/items/${body.item.id}`, { method: 'PATCH', body: { note: '先留个备注' } });
  assert.equal(res.status, 200);
  assert.equal(res.body.item.note, '先留个备注');
  const list = await call(base, '/api/review/items?subject=1');
  assert.equal(list.body.items[0].item.note, '先留个备注');
});

test('#1 列表过滤与计数：status/kind/subject 精确过滤，不猜测匹配', async (t) => {
  const { routes } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  await call(base, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '21' } });
  await call(base, '/api/review/items', { method: 'POST', body: { kind: 'artist_label', subjectKey: '22' } });
  const all = await call(base, '/api/review/items');
  assert.equal(all.body.items.length, 2);
  assert.deepEqual(all.body.counts, { open: 2, total: 2 });
  const byKind = await call(base, '/api/review/items?kind=work_owner_pending');
  assert.equal(byKind.body.items.length, 1);
  const bySubject = await call(base, '/api/review/items?subject=22');
  assert.equal(bySubject.body.items[0].item.kind, 'artist_label');
  const none = await call(base, '/api/review/items?subject=22');
  assert.equal(none.body.items[0].latestDecision, null); // 无结论即 null，不虚构
});
