// seq 92 G-CAND-98（换口面 92(4)(5)(6)(7)）与 D2 单元判定（§11 行 10 选口判定面；
// 真实转发链在 tests/integration/platform/port-pool.test.js）。判据＝fill.json 各行 plan 逐点。
// （自 port-pool.test.js 按规则簇拆分，用例文本与断言逐字保留。）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import {
  FULL, ajax, coolDown, granted, image, qualifyAll,
} from './port-pool-helpers.js';

// ── seq 92 (4)：换口——最多 4 备用口、按核验且当前可用依次试、不合格/同出口不凑数 ──

test('92(4) 换口链：依次给出最多 4 个备用口，第 5 备不存在', () => {
  const pool = createPortPool();
  qualifyAll(pool);
  let tried = [7911];
  const chain = [];
  for (let i = 0; i < 5; i++) {
    const r = pool.switchPort({ port: tried.at(-1), outcome: 'timeout', tried, accountUid: 'u1' });
    if (i < 4) {
      assert.equal(r.allowed, true);
      assert.equal(r.next, 7912 + i);
      chain.push(r.next);
      tried = [...tried, r.next];
    } else {
      assert.equal(r.next, null);
      assert.equal(r.reason, 'alternates_exhausted');
    }
  }
  assert.deepEqual(chain, [7912, 7913, 7914, 7915]); // 主＋4 备，无第 5 备
});

test('92(4) 未过资格与冷却中的口不为凑数参与；实际可用不足 4 按实际数', async () => {
  const pool = createPortPool();
  qualifyAll(pool);
  // 7912 未过资格、7913 冷却中、7914/7915 同失败口受限出口
  pool.setQualification(7912, { ...FULL, cookieAccountUid: '' });
  pool.setQualification(7913, { ...FULL, cookieAccountUid: 'u2' });
  await coolDown(pool, 7913, 60000, { accountUid: 'u2' });
  pool.setQualification(7913, FULL);
  pool.setExitMapping(7914, 'up-X');
  pool.setExitMapping(7915, 'up-X');
  const r1 = pool.switchPort({ port: 7911, outcome: 'connection', tried: [7911, 7914], accountUid: 'u1' });
  assert.equal(r1.next, 7916); // 跳过 7912/7913/7915（同出口）——不为凑数参与
  const r2 = pool.switchPort({ port: 7911, outcome: 'connection', tried: [7911, 7914, 7916], accountUid: 'u1' });
  assert.equal(r2.next, 7917);
  const r3 = pool.switchPort({ port: 7911, outcome: 'connection', tried: [7911, 7914, 7916, 7917], accountUid: 'u1' });
  assert.equal(r3.next, 7918);
  const r4 = pool.switchPort({ port: 7911, outcome: 'connection', tried: [7911, 7914, 7916, 7917, 7918], accountUid: 'u1' });
  assert.equal(r4.next, null);
  // 实际可用不足 4：只合格 2 口时链只有 1 备
  const small = createPortPool();
  small.setQualification(7911, FULL);
  small.setQualification(7915, FULL);
  assert.equal(small.switchPort({ port: 7911, outcome: 'connection', tried: [7911], accountUid: 'u1' }).next, 7915);
  assert.equal(small.switchPort({ port: 7915, outcome: 'connection', tried: [7911, 7915], accountUid: 'u1' }).next, null);
});

// ── D2（二审 r4）：换口真实生效 ──

test('D2（二审 r4）pool.run 换口真实生效：6 合格口恒 connection 故障 → 5 个互不相同口、tried 无重复', async () => {
  const pool = createPortPool();
  qualifyAll(pool, { from: 2 }); // 6 个合格口：7913—7918
  const seen = [];
  const r = await pool.run(ajax(), async (egress, port) => {
    seen.push(port);
    return { outcome: 'connection' };
  });
  assert.equal(r.ok, false);
  assert.equal(r.outcome, 'connection');
  assert.equal(r.result?.outcome, 'connection');
  // 主口＋最多 4 备＝最多 5 口；seen 中 5 个互不相同的端口（换口确实换了，下一轮真用 sw.next）
  assert.equal(seen.length, 5);
  assert.equal(new Set(seen).size, 5, 'seen 必须互不相同');
  assert.deepEqual(r.tried, seen, 'tried＝实际用过的口序列');
  assert.equal(new Set(r.tried).size, r.tried.length, 'tried 无重复');
});

// ── seq 92 (5)/821 (3)：429 走 GM-196 冷却不换口；401/403/404/登录态不伪装 ──

test('92(5) 429 不得靠换口绕过 GM-196；401/403/404/登录态保留核验不伪装', () => {
  const pool = createPortPool();
  qualifyAll(pool);
  assert.deepEqual(pool.switchPort({ port: 7911, outcome: 'http_429', tried: [7911] }), {
    allowed: false,
    reason: 'rate_limit_cooldown_gm196',
  });
  for (const outcome of ['http_401', 'http_403', 'http_404', 'requires_login', 'http_500']) {
    const r = pool.switchPort({ port: 7911, outcome, tried: [7911] });
    assert.deepEqual(r, { allowed: false, reason: 'not_a_switchable_failure' }, outcome);
  }
});

// ── seq 92 (6)/(7)：成功后校验归 B06（本池无完成判定面）；耗尽/全冷却留置不虚报 ──

test('92(6)(7)+818(3) 调度面枚举：含出口归属和隔离证据查询，无完成判定、无抢占', () => {
  const pool = createPortPool();
  assert.deepEqual(Object.keys(pool).sort(), [
    'acquire',
    'cooldownRemaining',
    'detailPorts',
    'existencePorts',
    'exitOwner',
    'exitSharedWithOtherAccount',
    'hasInFlight',
    'hasQualifiedPort',
    'hasSuccessSince',
    'queued',
    'run',
    'setExitMapping',
    'setQualification',
    'switchPort',
  ]);
});

test('92(7) 4 备耗尽或全部冷却：任务留置交既有退避，不虚报完成、无同轮齐射', async () => {
  const pool = createPortPool();
  // 全部冷却：申请留置（不拒绝、不授予）
  qualifyAll(pool);
  await coolDown(pool, 7911, 60000);
  for (const port of LIMITS.PORT_CANDIDATES) assert.ok(pool.cooldownRemaining(port) > 0);
  const h = pool.acquire(image());
  let resolved = false;
  h.wait.then(() => {
    resolved = true;
  }, () => {});
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false);
  assert.equal(h.cancel(), true);
  await assert.rejects(h.wait, { code: 'cancelled' });
  // 换口链 4 备耗尽后无第 5 备（上抛由调用方执行）
  let tried = [7911];
  for (let i = 0; i < 4; i++) {
    const r = pool.switchPort({ port: tried.at(-1), outcome: 'read_failed', tried, accountUid: 'u1' });
    assert.equal(r.next, null); // 全冷却：无可用备口
    break;
  }
});
