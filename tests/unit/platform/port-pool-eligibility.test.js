// seq 92 G-CAND-98（资格面 92(1)(2)(3)）与 821(3) 单元判定（§11 行 10 选口判定面；
// 真实转发链在 tests/integration/platform/port-pool.test.js）。判据＝fill.json 各行 plan 逐点。
// （自 port-pool.test.js 按规则簇拆分，用例文本与断言逐字保留。）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import {
  FULL, ajax, coolDown, fakeClock, granted, image, qualifyAll,
} from './port-pool-helpers.js';

// ── seq 92 (1)：候选上限 8；可用<候选退化 ──

test('92(1) 候选枚举上限＝8（7911～7918），非候选口拒绝登记', () => {
  assert.equal(LIMITS.PORT_CANDIDATES.length, 8);
  assert.deepEqual([...LIMITS.PORT_CANDIDATES], [7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918]);
  const pool = createPortPool();
  assert.throws(() => pool.setQualification(7919, FULL), /port_not_candidate/);
});

test('92(1) 可用<候选退化：仅 2 口合格时分配照常、其余口不参与', async () => {
  const pool = createPortPool();
  qualifyAll(pool, { from: 6 }); // 仅 7917/7918
  // 候选序内先填满 7917（3 槽）再填 7918；未合格口（7911—7916）从不出现
  const grants = [];
  for (let i = 0; i < 6; i++) grants.push(await granted(pool.acquire(image())));
  assert.deepEqual(
    grants.map((g) => g.port),
    [7917, 7917, 7917, 7918, 7918, 7918],
  );
  const fifth = pool.acquire(image()); // 两口槽满→留置
  let resolved = false;
  fifth.wait.then(() => {
    resolved = true;
  });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false);
  grants[0].release();
  assert.equal((await fifth.wait).port, 7917);
  (await fifth.wait).release();
  for (const g of grants.slice(1)) g.release();
});

// ── seq 92 (2)：四类流量覆盖；图片路径可选中前 3 名之外的合格口 ──

test('92(2) 注入后图片请求可选中前 3 名之外的合格口（旧「优先3口」参数不复存在）', async () => {
  const pool = createPortPool();
  pool.setQualification(7916, FULL); // 只合格第 6 口
  const g = await granted(pool.acquire(image({ category: 'original' })));
  assert.equal(g.port, 7916);
  g.release();
});

test('92(2) 四类流量（目录/详情 Ajax、封面、前台预览、原图）同池分配', async () => {
  const pool = createPortPool();
  qualifyAll(pool);
  const kinds = [
    ajax({ category: 'catalog' }),
    ajax({ category: 'detail' }),
    image({ category: 'cover' }),
    image({ category: 'preview', tier: 'preview' }),
    image({ category: 'original', tier: 'download' }),
  ];
  const handles = kinds.map((t) => pool.acquire(t));
  const ports = [];
  for (const h of handles) ports.push((await h.wait).port);
  assert.deepEqual(ports, [7911, 7911, 7911, 7911, 7911]); // 同口 Ajax 与图片分账下均可授予
});

// ── seq 92 (3)：六项资格；禁跨账号借 Cookie；端口数≠独立出口数 ──

test('92(3) 六项资格逐项核验：任一缺席即不合格且失败项可见', () => {
  const pool = createPortPool();
  for (const [key, patch] of [
    ['listener', { listener: false }],
    ['cookie', { cookieAccountUid: '' }],
    ['resource_access', { resourceAccess: false }],
    ['exit_health', { exitHealth: false }],
    ['isolation', { isolation: false }],
    ['cooldown', { cooldownClear: false }],
  ]) {
    const r = pool.setQualification(7911, { ...FULL, ...patch });
    assert.equal(r.qualified, false, key);
    assert.deepEqual(r.failedItems, [key]);
  }
  assert.equal(pool.setQualification(7911, FULL).qualified, true);
});

test('92(3) 禁跨账号借 Cookie：他账号任务在该口 0 授予', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'A' });
  const ok = await granted(pool.acquire(image({ accountUid: 'A' })));
  assert.equal(ok.port, 7911);
  ok.release();
  const other = pool.acquire(image({ accountUid: 'B' }));
  let resolved = false;
  other.wait.then(() => {
    resolved = true;
  }, () => {});
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false); // B 永远等不到 A 的口
  assert.equal(other.cancel(), true);
  await assert.rejects(other.wait, { code: 'cancelled' });
});

test('92(3) 端口数≠独立出口数：共享受限出口的口不互为主备', () => {
  const pool = createPortPool();
  qualifyAll(pool);
  pool.setExitMapping(7911, 'up-A');
  pool.setExitMapping(7912, 'up-A'); // 与 7911 同一受限出口
  const r = pool.switchPort({ port: 7911, outcome: 'connection', tried: [7911], accountUid: 'u1' });
  assert.equal(r.allowed, true);
  assert.equal(r.next, 7913); // 跳过同出口的 7912
});

test('92(3)+R3-B01 隔离证据查询三态：未登记=null 未知、他账号共享=true、同账号/独享=false', () => {
  const pool = createPortPool();
  // 未登记＝未知（r6 R3-B01）：不得读成「已确认不共享」——false 只属于已登记且核验过的口
  assert.equal(pool.exitSharedWithOtherAccount(7911, 'u1'), null, '无端口状态＝事实未知');
  pool.setQualification(7913, FULL); // 端口状态存在但出口未登记（setQualification 不造出口事实）
  assert.equal(pool.exitSharedWithOtherAccount(7913, 'u1'), null, 'exitKey 未登记＝事实未知');
  // 已登记：跨账号共享判定
  pool.setExitMapping(7911, 'up-A');
  pool.setExitMapping(7912, 'up-A'); // 与 7911 同一受限出口
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'u1' });
  assert.equal(pool.exitSharedWithOtherAccount(7912, 'u2'), true, '他账号（u1）合格口占用同一出口');
  assert.equal(pool.exitSharedWithOtherAccount(7912, 'u1'), false, '同账号不构成跨账号共享');
  // 同口换账号覆写重登记：查自身不算共享（接管，非共享）
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'u2' });
  assert.equal(pool.exitSharedWithOtherAccount(7911, 'u2'), false);
});

// ── 821(3)：429 冷却期内不参与分配 ──

test('821(3) 429 后冷却期内该口不参与分配、期满恢复（间隔仍受约束）', async () => {
  const clock = fakeClock();
  const pool = createPortPool({ now: clock.now });
  pool.setQualification(7911, FULL);
  const g = await granted(pool.acquire(image()));
  assert.equal(g.port, 7911);
  g.release();
  await coolDown(pool, 7911, 2000);
  const blocked = pool.acquire(image());
  let resolved = false;
  blocked.wait.then(() => {
    resolved = true;
  }, () => {});
  clock.advance(1999);
  pool.setQualification(7911, FULL); // 资格重登记不解除冷却
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false); // 冷却未满不授予
  assert.equal(blocked.cancel(), true); // 交既有退避/重试
  await assert.rejects(blocked.wait, { code: 'cancelled' });
  clock.advance(1);
  const after = pool.acquire(image());
  assert.equal((await after.wait).port, 7911);
  (await after.wait).release();
});
