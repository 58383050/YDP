// seq 536 / G-CAND-557：待核队列 HTTP 公开面只提供列表/登记/解决，不暴露内部单条 GET 或删除/覆盖入口。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-arb-surface-' });

test('536 待核队列 HTTP 公开面只有 list/add/resolve', async () => {
  const srv = getServer();
  const listRes = await srv.request('GET', '/api/arbitration/pending');
  assert.equal(listRes.status, 200);
  assert.deepEqual(listRes.body, { items: [] });

  const addRes = await srv.request('POST', '/api/arbitration/pending', {
    id: 'ARB-PUB-1',
    conflict: 'conflict text',
    evidencePath: 'docs/',
    risk: 'risk text',
    verification: 'verify text',
  });
  assert.equal(addRes.status, 200);
  assert.equal(addRes.body.id, 'ARB-PUB-1');

  for (const [method, urlPath] of [
    ['GET', '/api/arbitration/pending/ARB-PUB-1'],
    ['DELETE', '/api/arbitration/pending/ARB-PUB-1'],
    ['PUT', '/api/arbitration/pending/ARB-PUB-1'],
    ['PATCH', '/api/arbitration/pending/ARB-PUB-1'],
  ]) {
    const res = await srv.request(method, urlPath, method === 'PUT' || method === 'PATCH' ? {} : undefined);
    assert.ok(res.status === 404 || res.status === 405, `禁止内部单条/覆写入口 ${method} ${urlPath}，实际 ${res.status}`);
  }

  const resolveRes = await srv.request('POST', '/api/arbitration/pending/ARB-PUB-1/resolve', {
    resolution: 'resolved by test',
  });
  assert.equal(resolveRes.status, 200);
  assert.equal(resolveRes.body.status, 'resolved');
});
