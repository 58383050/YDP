import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import { FULL, ajax, fakeClock, granted, image, qualifyAll } from './port-pool-helpers.js';

test('93(1)(4) 同口三类图片可重叠，未完成的传输不限制后续单图', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, FULL);
  const grants = await Promise.all(['cover', 'original', 'preview', 'cover'].map(category =>
    pool.acquire(image({ category })).wait));
  assert.deepEqual(grants.map(grant => grant.port), [7911, 7911, 7911, 7911]);
  for (const grant of grants) grant.release();
  assert.equal(pool.hasInFlight(7911), false);
});

test('93(2) 八个合格口可同时承载超过 24 条在途传输', async () => {
  const pool = createPortPool();
  qualifyAll(pool);
  const grants = await Promise.all(Array.from({ length: 32 }, () => pool.acquire(image()).wait));
  for (const port of LIMITS.PORT_CANDIDATES) {
    assert.equal(grants.filter(grant => grant.port === port).length, 4);
  }
  for (const grant of grants) grant.release();
});

test('93(3) 高清详情专属通道不在本池（随簇移交 B05-03）；Ajax/图片两类计数分开', async () => {
  const clock = fakeClock();
  const pool = createPortPool({ now: clock.now });
  pool.setQualification(7911, FULL);
  // image kind 收 detail 即抛（详情通道标志不存在）
  assert.throws(() => pool.acquire(image({ category: 'detail' })), /image_category_not_in_pool/);
  // 图片槽占满不影响 Ajax 计数（分账）
  const imgs = [];
  for (let i = 0; i < 3; i++) imgs.push(await granted(pool.acquire(image())));
  const a1 = await granted(pool.acquire(ajax()));
  clock.advance(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS);
  const a2 = await granted(pool.acquire(ajax()));
  clock.advance(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS);
  const a3 = await granted(pool.acquire(ajax()));
  clock.advance(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS);
  assert.deepEqual([a1.port, a2.port, a3.port], [7911, 7911, 7911]);
  const fourth = await granted(pool.acquire(ajax()));
  assert.equal(fourth.port, 7911);
  for (const grant of [...imgs, a1, a2, a3, fourth]) grant.release();
});

test('93(5) >150 图片大批次同口起始间隔≥1秒；非大批次不受限', async () => {
  const clock = fakeClock();
  const pool = createPortPool({ now: clock.now });
  pool.setQualification(7911, FULL);
  const g1 = await granted(pool.acquire(image({ batchCount: 151 })));
  assert.equal(g1.port, 7911);
  const g2 = pool.acquire(image({ batchCount: 151 }));
  let resolved = false;
  g2.wait.then(() => {
    resolved = true;
  });
  clock.advance(999);
  pool.setQualification(7911, FULL);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false); // 间隔未满
  clock.advance(1);
  pool.setQualification(7911, FULL); // 触发仲裁
  assert.equal((await g2.wait).port, 7911);
  (await g2.wait).release();
  g1.release();
  // 非大批次任务不受该间隔约束
  const g3 = await granted(pool.acquire(image({ batchCount: 10 })));
  assert.equal(g3.port, 7911);
  g3.release();
});

test('93(5) Ajax 慢批（>100）：起始间隔 1.6 秒，与在途量无关', async () => {
  const clock = fakeClock();
  const pool = createPortPool({ now: clock.now });
  pool.setQualification(7911, FULL);
  const s1 = await granted(pool.acquire(ajax({ batchCount: 101 })));
  // 起始间隔满足后第 2 路才可授予（2 重叠 ≠ 可同时起始）
  clock.advance(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS);
  const s2 = await granted(pool.acquire(ajax({ batchCount: 101 })));
  assert.deepEqual([s1.port, s2.port], [7911, 7911]); // 2 重叠成立
  const s3 = pool.acquire(ajax({ batchCount: 101 }));
  let resolved = false;
  s3.wait.then(() => {
    resolved = true;
  });
  clock.advance(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS - 1);
  pool.setQualification(7911, FULL);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false);
  s1.release();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false); // 间隔未满仍不授予
  clock.advance(1);
  pool.setQualification(7911, FULL);
  assert.equal((await s3.wait).port, 7911);
  (await s3.wait).release();
  s2.release();
  clock.advance(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS);
  const r1 = await granted(pool.acquire(ajax({ batchCount: 10 })));
  clock.advance(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS);
  const r2 = await granted(pool.acquire(ajax({ batchCount: 10 })));
  clock.advance(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS);
  const r3 = await granted(pool.acquire(ajax({ batchCount: 10 })));
  assert.deepEqual([r1.port, r2.port, r3.port], [7911, 7911, 7911]);
  for (const g of [r1, r2, r3]) g.release();
});
