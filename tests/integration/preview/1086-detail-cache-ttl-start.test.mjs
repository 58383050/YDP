// seq 1086（G-CAND-108）：24 小时固定从成功保存并校验起算；反复访问不续期；
// 只有合法完整替换才重置起点。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreviewCache } from '../../../src/server/preview/cache.js';

const HOUR = 3600 * 1000;

function clock(start = 2_000_000) {
  let t = start;
  return { now: () => t, advance: (ms) => { t += ms; } };
}

test('1086 命中不续期；过期后重取作为新起点再计 24 小时', async () => {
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
  await cache.get({ workId: 1 });
  c.advance(23 * HOUR);
  await cache.get({ workId: 1 }); // 命中
  assert.equal(calls, 1);
  c.advance(1.1 * HOUR); // 首次写入后 24.1h：命中过的条目仍过期
  const replaced = await cache.get({ workId: 1 });
  assert.equal(calls, 2);
  assert.equal(replaced.body[0], 2);
  c.advance(23.9 * HOUR); // 距替换写入 23.9h：命中
  await cache.get({ workId: 1 });
  assert.equal(calls, 2);
  c.advance(0.2 * HOUR); // 距替换写入 24.1h：再次过期
  await cache.get({ workId: 1 });
  assert.equal(calls, 3, '替换写入重置起点，之后同样固定 24 小时');
});

test('1086 过期回收不影响已返回给调用方的结果对象', async () => {
  const c = clock();
  let calls = 0;
  const cache = createPreviewCache({
    now: c.now,
    ttlMs: 24 * HOUR,
    fetchPreview: async () => {
      calls += 1;
      return { ok: true, body: Buffer.from([calls]), contentType: 'image/png' };
    },
  });
  const first = await cache.get({ workId: 9 });
  c.advance(25 * HOUR);
  const second = await cache.get({ workId: 9 });
  assert.equal(calls, 2);
  assert.deepEqual([...first.body], [1], '已返回的旧结果不被回收改写');
  assert.deepEqual([...second.body], [2]);
});
