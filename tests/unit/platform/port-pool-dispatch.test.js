import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { FULL, granted, image } from './port-pool-helpers.js';

test('94(1)(2)(3)+818 时间窗口按优先级、同档 FIFO 放行，慢响应不占下一窗口', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const pool = createPortPool();
  pool.setQualification(7911, FULL);
  const held = await pool.acquire(image({ batch: true })).wait;
  const order = [];
  const queued = ['background', 'download', 'preview', 'prefetch', 'detail', 'background'].map((tier, index) =>
    pool.acquire(image({ tier, batch: true })).wait.then(grant => {
      order.push(index);
      grant.release();
    }));
  for (let count = 1; count <= queued.length; count++) {
    context.mock.timers.tick(1000);
    await Promise.resolve();
    assert.equal(order.length, count);
  }
  await Promise.all(queued);
  assert.deepEqual(order, [4, 3, 2, 1, 0, 5]);
  assert.equal(pool.hasInFlight(7911), true);
  held.release();
});

test('94(4)(5) 高优先级不抢占在途，外部参数不改变窗口或优先级', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const pool = createPortPool({ fairnessMs: 1, reservationSlots: 9 });
  pool.setQualification(7911, FULL);
  const held = await pool.acquire(image({ batch: true })).wait;
  const download = pool.acquire(image({ batch: true, tier: 'download', category: 'original' }));
  const preview = pool.acquire(image({ batch: true, tier: 'preview', category: 'preview' }));
  context.mock.timers.tick(999);
  assert.equal(preview.position(), 0);
  assert.equal(download.position(), 1);
  context.mock.timers.tick(1);
  (await preview.wait).release();
  assert.equal(pool.hasInFlight(7911), true);
  assert.equal(download.cancel(), true);
  await assert.rejects(download.wait, { code: 'cancelled' });
  held.release();
});

test('94(7) 完成/失败/取消/超时共用 release 收口，残留＝0', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, FULL);
  for (let round = 0; round < 2; round++) {
    const gs = [];
    for (let i = 0; i < 3; i++) gs.push(await granted(pool.acquire(image())));
    for (const g of gs) g.release(); // 各终态后调用方统一 release
  }
  // 两轮满用满还后，第 7 次申请立即授予——无残留泄漏
  const g = await granted(pool.acquire(image()));
  assert.equal(g.port, 7911);
  g.release();
  // 队列任务取消路径同样不残留
  const fill = [await pool.acquire(image({ batch: true })).wait];
  const h = pool.acquire(image({ batch: true }));
  assert.equal(h.cancel(), true);
  await assert.rejects(h.wait, { code: 'cancelled' });
  for (const g of fill) g.release();
});
