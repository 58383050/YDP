// seq 93 G-CAND-99 单元判定（§11 行 10 选口判定面；真实转发链在
// tests/integration/platform/port-pool.test.js）。判据＝fill.json 各行 plan 逐点。
// （自 port-pool.test.js 按规则簇拆分，用例文本与断言逐字保留。）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import { FULL, ajax, fakeClock, granted, image, qualifyAll } from './port-pool-helpers.js';

// ── seq 93：槽语义 / 24 上界 / 详情例外 / 旧 2 槽废止 / 批次与分账 ──

test('93(1) 每口合计 3 槽＝三类共争总额，非各类各 3', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, FULL);
  const a = await granted(pool.acquire(image({ category: 'cover' })));
  const b = await granted(pool.acquire(image({ category: 'preview', tier: 'preview' })));
  const c = await granted(pool.acquire(image({ category: 'original', tier: 'download' })));
  assert.deepEqual([a.port, b.port, c.port], [7911, 7911, 7911]); // 混合并发 3 路同口成立
  const d = pool.acquire(image({ category: 'cover' })); // 第 4 路留置（即便各类都未到 3）
  let resolved = false;
  d.wait.then(() => {
    resolved = true;
  });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false);
  a.release();
  const dGrant = await d.wait;
  assert.equal(dGrant.port, 7911);
  dGrant.release();
});

test('93(4) 旧「每口2槽」已废止：同口 3 路并发成立', async () => {
  assert.equal(LIMITS.IMAGE_SLOTS_PER_PORT, 3);
  const pool = createPortPool();
  pool.setQualification(7911, FULL);
  const gs = [];
  for (let i = 0; i < 3; i++) gs.push(await granted(pool.acquire(image())));
  assert.equal(gs.filter((g) => g.port === 7911).length, 3);
  for (const g of gs) g.release();
});

test('93(2) 理论槽上限 24 仅作上界：八口全满即 24，第 25 路留置', async () => {
  assert.equal(LIMITS.THEORETICAL_SLOT_CAP, LIMITS.PORT_CANDIDATES.length * LIMITS.IMAGE_SLOTS_PER_PORT);
  const pool = createPortPool();
  qualifyAll(pool);
  const gs = [];
  for (let i = 0; i < 24; i++) gs.push(await granted(pool.acquire(image())));
  assert.equal(gs.length, 24);
  const extra = pool.acquire(image());
  let resolved = false;
  extra.wait.then(
    () => {
      resolved = true;
    },
    () => {}, // cancel 路径的拒绝由下方 assert.rejects 断言
  );
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false); // 上界收口，无更多承诺
  extra.cancel();
  await assert.rejects(extra.wait, { code: 'cancelled' });
  for (const g of gs) g.release();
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
  const a4 = pool.acquire(ajax());
  let resolved = false;
  a4.wait.then(
    () => {
      resolved = true;
    },
    () => {}, // cancel 路径的拒绝由下方 assert.rejects 断言
  );
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false); // Ajax 自己的 3 在途约束独立生效
  a4.cancel();
  await assert.rejects(a4.wait, { code: 'cancelled' });
  for (const g of [...imgs, a1, a2, a3]) g.release();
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

test('93(5) Ajax 慢批（>100）：2 重叠、起始间隔 1.6 秒；常规 3 在途', async () => {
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
  assert.equal(resolved, false); // 重叠满（s1/s2 在途）且间隔未满：不授予
  s1.release(); // 重叠腾出一格，但距 s2 起始仍差 1ms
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
