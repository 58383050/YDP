// seq 1087（G-CAND-109）：进程退出/崩溃后，未校验完成的详情字节安全丢弃；下一次打开重下；
// 应用内切换页面不清缓存。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { createDetailQueue } from '../../../src/server/preview/detail-queue.js';
import { deferred } from '../../unit/preview/_detail-helpers.js';

test('1087 退出丢弃在途未完成字节：clear 后迟到结果不落缓存，下次重取', async () => {
  let calls = 0;
  const gate = deferred();
  const cache = createPreviewCache({
    fetchPreview: () => {
      calls += 1;
      return gate.promise;
    },
  });
  const inflight = cache.get({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  cache.clear();
  gate.resolve({ ok: true, body: Buffer.from([1, 2, 3]), contentType: 'image/png' });
  assert.equal((await inflight).ok, true, '进程退出前已在途的调用按原路径收口');
  await cache.get({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(calls, 2, '退出后不保留跨进程片段，下一次打开重下');
});

test('1087 应用内切换页面不清缓存：leave 不清已完成缓存', async () => {
  let calls = 0;
  const cache = createPreviewCache({
    fetchPreview: async () => {
      calls += 1;
      return { ok: true, body: Buffer.from([1]), contentType: 'image/png' };
    },
  });
  const queue = createDetailQueue({ fetchDetail: cache.get });
  await queue.open({ workId: 2, pageKey: 'p0' });
  queue.leave({ workId: 2, pageKey: 'p0' });
  await queue.open({ workId: 2, pageKey: 'p0' });
  assert.equal(calls, 1, '同一进程内重新打开命中已完成缓存');
});
