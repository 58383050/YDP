// seq 94 G-CAND-100 单元判定（§11 行 10 选口判定面；真实转发链在
// tests/integration/platform/port-pool.test.js）。判据＝fill.json 各行 plan 逐点。
// （自 port-pool.test.js 按规则簇拆分，用例文本与断言逐字保留。）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { FULL, fakeClock, granted, image } from './port-pool-helpers.js';

// ── seq 94：仲裁 ──

test('94(1) 新释放槽优先当前等待的高清预览（即便正式下载先到）', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, FULL);
  const fill = [];
  for (let i = 0; i < 3; i++) fill.push(await granted(pool.acquire(image())));
  const dl = pool.acquire(image({ category: 'original', tier: 'download' }));
  const pv = pool.acquire(image({ category: 'preview', tier: 'preview' }));
  fill[0].release(); // 唯一新释放槽
  assert.equal((await pv.wait).port, 7911); // 预览赢
  (await pv.wait).release();
  assert.equal((await dl.wait).port, 7911); // 下载随后照常获得
  (await dl.wait).release();
  for (const g of fill.slice(1)) g.release();
});

test('94(2) 正式下载防饿死：等待过阈值后收敛获得新释放槽（[选择]3 内置常数）', async () => {
  const clock = fakeClock();
  const pool = createPortPool({ now: clock.now });
  pool.setQualification(7911, FULL);
  const fill = [];
  for (let i = 0; i < 3; i++) fill.push(await granted(pool.acquire(image())));
  const dl = pool.acquire(image({ category: 'original', tier: 'download' }));
  // 连续浏览/反复打开高清：预览先入队、新释放槽持续被预览抢先（rank 1 < download 2）
  clock.advance(1000);
  const pv1 = pool.acquire(image({ category: 'preview', tier: 'preview' }));
  fill[0].release();
  const g1 = await pv1.wait;
  clock.advance(1000);
  const pv2 = pool.acquire(image({ category: 'preview', tier: 'preview' }));
  g1.release();
  const g2 = await pv2.wait;
  clock.advance(1000);
  const pv3 = pool.acquire(image({ category: 'preview', tier: 'preview' }));
  g2.release();
  const g3 = await pv3.wait;
  // 累计等待 31000 ≥ 阈值 30000：下一个新释放槽必须给下载（连续高清不再抢占）
  clock.advance(28000);
  const pv4 = pool.acquire(image({ category: 'preview', tier: 'preview' }));
  g3.release();
  const dlGrant = await dl.wait;
  assert.equal(dlGrant.port, 7911);
  dlGrant.release();
  // 预览不丢失：下载收口后照常获得
  (await pv4.wait).release();
  fill[1].release();
  fill[2].release();
});

test('94(3)+818 前台两类高于后台；后台被压后留存并在空档继续', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, FULL);
  const fill = [];
  for (let i = 0; i < 3; i++) fill.push(await granted(pool.acquire(image()))); // 3 槽占满
  const bg1 = pool.acquire(image({ category: 'cover', tier: 'background' }));
  const bg2 = pool.acquire(image({ category: 'cover', tier: 'background' })); // 后台更早排队
  const pv = pool.acquire(image({ category: 'preview', tier: 'preview' }));
  const dl = pool.acquire(image({ category: 'original', tier: 'download' }));
  // 逐个释放：预览、下载先于两个更早排队且此刻唯一的后台
  fill[0].release();
  assert.equal((await pv.wait).port, 7911); // 前台预览赢
  fill[1].release();
  assert.equal((await dl.wait).port, 7911); // 前台下载赢
  // 后台不丢失不改判失败：空档继续（同级 FIFO）
  (await pv.wait).release();
  assert.equal((await bg1.wait).port, 7911);
  (await dl.wait).release();
  assert.equal((await bg2.wait).port, 7911);
  (await bg1.wait).release();
  (await bg2.wait).release();
});

test('94(4) 只仲裁新释放槽：在途传输不被新任务强制中止', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, FULL);
  const g1 = await granted(pool.acquire(image({ tier: 'background' })));
  const g2 = await granted(pool.acquire(image({ tier: 'background' })));
  const g3 = await granted(pool.acquire(image({ tier: 'background' })));
  // 高优先级任务到达：在途三路不被中止（句柄仍持有、无 abort API）
  const pv = pool.acquire(image({ category: 'preview', tier: 'preview' }));
  let resolved = false;
  pv.wait.then(() => {
    resolved = true;
  });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false); // 只能等释放，不能抢占
  assert.equal(typeof g1.release, 'function');
  g1.release();
  assert.equal((await pv.wait).port, 7911); // g2/g3 在途不受影响
  (await pv.wait).release();
  g2.release();
  g3.release();
});

test('94(5) [选择]3：阈值是实现内置常数，不接受配置注入', async () => {
  const clock = fakeClock();
  const tuned = createPortPool({ now: clock.now, fairnessMs: 1, reservationSlots: 9 });
  tuned.setQualification(7911, FULL);
  const fill = [];
  for (let i = 0; i < 3; i++) fill.push(await granted(tuned.acquire(image())));
  const dl = tuned.acquire(image({ category: 'original', tier: 'download' }));
  const pv = tuned.acquire(image({ category: 'preview', tier: 'preview' }));
  clock.advance(1); // 若接受 fairnessMs=1，此刻下载应升级抢在预览前——必须没有
  fill[0].release();
  const pvGrant = await pv.wait;
  assert.equal(pvGrant.port, 7911); // 预览仍赢：外来参数无效
  dl.cancel(); // dl 仍留队列（预览未释放，槽仍满）：取消成立
  await assert.rejects(dl.wait, { code: 'cancelled' });
  pvGrant.release();
  fill[1].release();
  fill[2].release();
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
  const fill = [];
  for (let i = 0; i < 3; i++) fill.push(await granted(pool.acquire(image())));
  const h = pool.acquire(image());
  assert.equal(h.cancel(), true);
  await assert.rejects(h.wait, { code: 'cancelled' });
  for (const g of fill) g.release();
});
