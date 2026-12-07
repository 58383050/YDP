// seq 95/96/99 / G-CAND-101/102/105：普通预取在途时打开同一页，详情必须立即走独立
// 取图通道，不得继续等普通预取 Promise。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { deferred } from '../../unit/preview/_detail-helpers.js';

test('95 普通预取在途时打开当前页，详情立即取图并成为可信命中', async () => {
  const ordinary = deferred();
  const detail = deferred();
  const calls = [];
  const cache = createPreviewCache({
    fetchPreview: async () => {
      calls.push('detail');
      return detail.promise;
    },
    fetchPrefetch: async () => {
      calls.push('ordinary');
      return ordinary.promise;
    },
  });
  const args = { workId: 1, pageKey: 'p0', scope: 'P:u1' };

  cache.prefetch(args);
  assert.deepEqual(calls, ['ordinary']);

  const opened = cache.get(args);
  assert.deepEqual(calls, ['ordinary', 'detail'], '打开详情立即走独立取图，不等普通队列');

  detail.resolve({ ok: true, body: Buffer.from([2]), contentType: 'image/png' });
  assert.deepEqual([...(await opened).body], [2]);

  ordinary.resolve({ ok: true, body: Buffer.from([1]), contentType: 'image/png' });
  await new Promise((resolve) => setTimeout(resolve, 0));
  const again = await cache.get(args);
  assert.deepEqual([...again.body], [2], '迟到的普通预取不得覆盖当前详情结果');
  assert.deepEqual(calls, ['ordinary', 'detail']);
});
