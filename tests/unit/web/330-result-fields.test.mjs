import test from 'node:test';
import assert from 'node:assert/strict';
import { resultFields, evidenceRows } from '../../../src/web/dashboard/result-fields.js';

test('330/342 已存快照的逐 PID 页数可见，缺分子不冒充零', () => {
  const rows = resultFields('P', { validDetail: null, pidPages: [
    { pid: '581', complete: 4, total: 5 }, { pid: '582', complete: null, total: 3 },
  ] }, []);
  assert.match(rows.find(r => r.key === 'validDetail').text, /未知/);
  assert.equal(rows.find(r => r.label === 'PID 581').text, '4/5');
  assert.match(rows.find(r => r.label === 'PID 582').text, /未知/);
});

test('330 来源状态与故障时间可读，缺分类仍明确是失败', () => {
  const [status, fail] = evidenceRows([
    { kind: 'observation', uid: 'abc', outcome: 'timeout', ts: 1700000000000 },
    { kind: 'failure', reason: 'timeout' },
  ], 'Y');
  assert.match(status.text, /2023-11-.*UID abc.*超时/);
  assert.match(fail.label, /失败/);
});
