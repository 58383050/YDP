// 712：批量形态只在请求面判定一次；已解析单位入口不重复判定。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request } from './_fixture.js';

test('712 已解析单位入口无批量词汇，批量判定只在请求面一处', async (t) => {
  const f = downloadFixture(t);
  const batch = await f.service.requestCard({ items: [request()] });
  assert.equal(batch.created, false);
  assert.equal(batch.reason, 'batch_not_supported', '请求面一次判批量形态');
  assert.equal(f.repo.listTasks().length, 0);
});
