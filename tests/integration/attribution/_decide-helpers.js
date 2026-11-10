// 结论共用调用（自 decisions.test.js 拆出）：真实 API #2/#4 建立（方案 §7.1 夹具纪律）。
// 同一事实一处表示：各用例文件共用本文件，不各抄一份。
import assert from 'node:assert/strict';
import { call } from './_fixture.js';

export async function receive(base, kind, subjectKey, extra = {}) {
  const res = await call(base, '/api/review/items', { method: 'POST', body: { kind, subjectKey, ...extra } });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body;
}

export async function decide(base, itemId, body) {
  return call(base, `/api/review/items/${itemId}/decision`, { method: 'POST', body });
}
