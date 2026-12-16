import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { FULL, image } from '../../unit/platform/port-pool-helpers.js';
import { deferred } from '../../unit/preview/_detail-helpers.js';

test('95 同页预取转当前详情，提升在途优先级且仅传输一次', async () => {
  const ordinary = deferred();
  let tier;
  let calls = 0;
  const cache = createPreviewCache({
    fetchPreview: async () => assert.fail('重复取图'),
    fetchPrefetch: async (_args, tierOf) => {
      calls++;
      tier = tierOf;
      return ordinary.promise;
    },
  });
  const args = { workId: 1, pageKey: 'p0', scope: 'P:u1' };
  cache.prefetch(args);
  assert.equal(tier(), 'prefetch');
  const opened = cache.get(args);
  cache.prefetch(args);
  assert.equal(tier(), 'detail');
  ordinary.resolve({ ok: true, body: Buffer.from([1]), contentType: 'image/png' });
  assert.deepEqual([...(await opened).body], [1]);
  assert.deepEqual([...(await cache.get(args)).body], [1]);
  assert.equal(calls, 1);
});

test('95 预取转为当前详情后，唯一授权口失效立即结束等待', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, { ...FULL, cookies: 'session' });
  const held = await Promise.all(Array.from({ length: 3 }, () => pool.acquire(image()).wait));
  const cache = createPreviewCache(createHdFetcher({
    factsOf: () => ({ versions: [{ source: 'P', sourcePid: '11', status: 'ok' }] }),
    priority: { pick: () => 'P' },
    pool,
  }));
  const args = { workId: 1, scope: 'P:u1' };
  cache.prefetch(args);
  const opened = cache.get(args);
  pool.setQualification(7911, {});
  for (const grant of held) grant.release();
  const result = await Promise.race([opened, new Promise(resolve => setImmediate(resolve, null))]);
  assert.equal(result?.outcome, 'no_eligible_port');
});
