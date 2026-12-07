// seq 101（G-CAND-107）：高清详情临时缓存只在成功保存并校验后 24 小时内有效；
// 到期不可命中、不自动触发详情任务，重新访问才经合法网络请求重取。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreviewCache } from '../../../src/server/preview/cache.js';

const HOUR = 3600 * 1000;

function clock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms) => { t += ms; } };
}

test('101 24 小时窗口内命中；到期后不命中且只在再次访问时重取', async () => {
  let calls = 0;
  const c = clock();
  const cache = createPreviewCache({
    now: c.now,
    ttlMs: 24 * HOUR,
    fetchPreview: async () => {
      calls += 1;
      return { ok: true, body: Buffer.from([calls]), contentType: 'image/png' };
    },
  });
  const first = await cache.get({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(first.ok, true);
  c.advance(23 * HOUR);
  assert.equal((await cache.get({ workId: 1, pageKey: 'p0', scope: 'P:u1' })).body[0], 1);
  assert.equal(calls, 1);

  c.advance(2 * HOUR); // 距成功写入 25h
  assert.equal(calls, 1, '过期本身不自动启动详情任务');
  const again = await cache.get({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(again.body[0], 2, '再次访问才重取');
  assert.equal(calls, 2);
});
