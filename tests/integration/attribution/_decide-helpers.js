// 结论共用调用：经真实服务进程 HTTP API #2/#4 建立。
import assert from 'node:assert/strict';
import { call } from './_fixture.js';

export async function receive(srv, kind, subjectKey, extra = {}) {
  const res = await call(srv, '/api/review/items', { method: 'POST', body: { kind, subjectKey, ...extra } });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body;
}

export async function decide(srv, itemId, body) {
  return call(srv, `/api/review/items/${itemId}/decision`, { method: 'POST', body });
}
