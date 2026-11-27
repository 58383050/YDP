// r5 B1 单元：端口资格判读逻辑（探测＝login 既有权威会话校验的返回形状判读）。
// verifySession 注入替身返回形状＝PROTOCOLS.P.verify 真实返回（ok/reason；reason ∈
// errorKind | requires_login | identity_mismatch | status_NNN）——真实 login.verifySession
// 全链（真实 http-get、真实 socket、假源站）在集成侧 port-qualification.test.js 验证。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createPortQualifier } from '../../../src/server/platform/port-qualification.js';
import { LIMITS } from '../../../src/server/platform/limits.js';

// 自持监听或既有占用（环境无关）：候选口被外部进程占用（如本机 verge-mihomo）时，
// TCP 探测同样成立——两种情形都保证 listener=true，探测分支可执行。
async function heldListener(t) {
  for (const port of LIMITS.PORT_CANDIDATES) {
    try {
      const server = net.createServer(() => {});
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, '127.0.0.1', resolve);
      });
      t.after(() => new Promise((r) => server.close(r)));
      return port;
    } catch (err) {
      if (err?.code === 'EADDRINUSE') return port; // 外部占用＝监听事实同样成立，直接可用
      throw err;
    }
  }
  throw new Error('no candidate port available');
}

// 已释放的候选口（保证 TCP 探测失败）；全部候选口被外部占用时返回 null（调用方跳过该用例）。
async function freedCandidatePort() {
  for (const port of LIMITS.PORT_CANDIDATES) {
    const server = net.createServer(() => {});
    try {
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, '127.0.0.1', resolve);
      });
    } catch (err) {
      if (err?.code === 'EADDRINUSE') continue; // 外部占用，无法释放
      throw err;
    }
    await new Promise((r) => server.close(r));
    return port;
  }
  return null;
}

function qualifierWith(verifyImpl, { nodeRefs = () => new Map() } = {}) {
  const pool = createPortPool();
  const calls = [];
  const qualifier = createPortQualifier({
    pool,
    verifySession: async (arg) => {
      calls.push(arg);
      return verifyImpl(arg);
    },
    nodeRefs,
  });
  return { pool, qualifier, calls };
}

// n 个互异候选口（自持监听或外部占用，监听事实都成立）。
async function heldListeners(t, n) {
  const ports = [];
  for (const port of LIMITS.PORT_CANDIDATES) {
    if (ports.length === n) break;
    try {
      const server = net.createServer(() => {});
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, '127.0.0.1', resolve);
      });
      t.after(() => new Promise((r) => server.close(r)));
    } catch (err) {
      if (err?.code !== 'EADDRINUSE') throw err; // 外部占用＝监听事实同样成立
    }
    ports.push(port);
  }
  if (ports.length < n) throw new Error('not enough candidate ports');
  return ports;
}

test('r5 B1 {status:0}（status_0）：未取得响应 → exitHealth/resourceAccess=false、cooldownClear=null、整口不合格', async (t) => {
  const port = await heldListener(t);
  const { qualifier, calls } = qualifierWith(async () => ({ ok: false, reason: 'status_0' }));
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: 'PHPSESSID=sid-ok-1' });
  assert.equal(calls.length, 1, '监听成立且凭据可得 → 探测发起（经口 egress）');
  assert.deepEqual(calls[0].egress, { kind: 'port', port }, '探测经该口通道');
  assert.equal(r.probe, 'status_0');
  assert.equal(r.qualified, false, 'status 0＝未取得响应，不得判合格');
  assert.deepEqual(r.failedItems, ['cookie', 'resource_access', 'exit_health', 'isolation', 'node_isolation']);
});

test('r5 B1 真实通道连接失败形状（errorKind=connection）：同未取得响应，整口不合格', async (t) => {
  const port = await heldListener(t);
  const { qualifier } = qualifierWith(async () => ({ ok: false, reason: 'connection' }));
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: 'PHPSESSID=sid-ok-1' });
  assert.equal(r.probe, 'connection');
  assert.equal(r.qualified, false);
  assert.deepEqual(r.failedItems, ['cookie', 'resource_access', 'exit_health', 'isolation', 'node_isolation']);
});

test('r5 B1 {status:403}：响应已抵达（exitHealth=true）但未授权 → resourceAccess=false、Cookie 不判有效、整口不合格', async (t) => {
  const port = await heldListener(t);
  const { qualifier } = qualifierWith(async () => ({ ok: false, reason: 'status_403' }));
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: 'PHPSESSID=sid-ok-1' });
  assert.equal(r.probe, 'status_403');
  assert.equal(r.qualified, false);
  assert.deepEqual(r.failedItems, ['cookie', 'resource_access', 'isolation', 'node_isolation']);
  assert.equal(r.failedItems.includes('exit_health'), false, '403 是真实响应，出口通路健康');
});

test('r5 B1 无响应（校验抛异常）：不能核验 ≠ 合格，整口不合格', async (t) => {
  const port = await heldListener(t);
  const { qualifier } = qualifierWith(async () => {
    throw new Error('probe channel down');
  });
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: 'PHPSESSID=sid-ok-1' });
  assert.equal(r.probe, 'threw');
  assert.equal(r.qualified, false);
  assert.deepEqual(r.failedItems, ['cookie', 'resource_access', 'exit_health', 'isolation', 'node_isolation']);
});

test('r5 B1 校验通过正例：Cookie 有效、资源授权、出口健康、冷却清——唯隔离不可核验（isolation=null）如实不合格', async (t) => {
  const port = await heldListener(t);
  const { qualifier } = qualifierWith(async () => ({ ok: true, uid: '777', username: '777' }));
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: 'PHPSESSID=sid-ok-1' });
  assert.equal(r.probe, 'ok');
  assert.deepEqual(r.failedItems, ['isolation', 'node_isolation'], '隔离/节点证据未取得——不得以端口号冒充出口或节点（r5 B1-3）');
  assert.equal(r.qualified, false, '六项未全部真实成立前不得合格');
});

// ── r6 R3-B01：隔离判读＝池内出口登记事实的唯一读点（三态验收断言）──

test('r6 R3-B01 未登记出口：isolation=null → failedItems 含 isolation，整口不合格', async (t) => {
  const port = await heldListener(t);
  const { qualifier } = qualifierWith(async () => ({ ok: true, uid: '777', username: '777' }));
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: 'PHPSESSID=sid-ok-1' });
  assert.equal(r.probe, 'ok');
  assert.deepEqual(r.failedItems, ['isolation', 'node_isolation'], '出口未登记＝未知（null），不得判合格');
  assert.equal(r.qualified, false);
});

test('r6 R3-B01 登记且无跨账号共享：isolation=true → failedItems 不含 isolation，整口合格', async (t) => {
  const [port] = await heldListeners(t, 1);
  const { pool, qualifier } = qualifierWith(
    async () => ({ ok: true, uid: '777', username: '777' }),
    { nodeRefs: () => new Map([[port, 'node-solo']]) },
  );
  pool.setExitMapping(port, 'observed-exit-1'); // 出口事实已登记（生产供给方＝B04 观测）
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: 'PHPSESSID=sid-ok-1' });
  assert.equal(r.probe, 'ok');
  assert.deepEqual(r.failedItems, [], '七项证据（六项资格＋节点互异）全部真实成立 → 合格');
  assert.equal(r.qualified, true);
});

test('r6 R3-B01 登记且与另一账号共享同一出口：isolation=false → failedItems 含 isolation，整口不合格', async (t) => {
  const [portA, portB] = await heldListeners(t, 2);
  const { pool, qualifier } = qualifierWith(
    async () => ({ ok: true, uid: '777', username: '777' }),
    { nodeRefs: () => new Map([[portA, 'node-a'], [portB, 'node-b']]) },
  );
  pool.setExitMapping(portA, 'observed-exit-shared');
  pool.setExitMapping(portB, 'observed-exit-shared'); // 与 A 同一实际出口
  const a = await qualifier.qualifyPort({ port: portA, accountUid: 'u1', cookies: 'PHPSESSID=a' });
  assert.equal(a.qualified, true, '首口无其他合格口占用同出口 → 隔离成立');
  const b = await qualifier.qualifyPort({ port: portB, accountUid: 'u2', cookies: 'PHPSESSID=b' });
  assert.equal(b.probe, 'ok');
  assert.deepEqual(b.failedItems, ['isolation'], '他账号（u1）合格口占用同一出口 → 隔离不成立（节点互异成立）');
  assert.equal(b.qualified, false);
});

test('r5 B1 requires_login：响应抵达但 Cookie 无效 → cookieAccountUid=null、resourceAccess=false', async (t) => {
  const port = await heldListener(t);
  const { qualifier } = qualifierWith(async () => ({ ok: false, reason: 'requires_login' }));
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: 'PHPSESSID=stale' });
  assert.deepEqual(r.failedItems, ['cookie', 'resource_access', 'isolation', 'node_isolation']);
  assert.equal(r.qualified, false);
});

test('r5 B1 429：已授权但限流 → resourceAccess=true、cooldownClear=false', async (t) => {
  const port = await heldListener(t);
  const { qualifier } = qualifierWith(async () => ({ ok: false, reason: 'status_429' }));
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: 'PHPSESSID=sid-ok-1' });
  assert.deepEqual(r.failedItems, ['cookie', 'isolation', 'cooldown', 'node_isolation']);
  assert.equal(r.qualified, false);
});

test('r5 B1 无凭据：不发起探测（不出网）、Cookie/资源/健康不成立、隔离与冷却未核验', async (t) => {
  const port = await heldListener(t);
  const { qualifier, calls } = qualifierWith(async () => {
    throw new Error('must not be called');
  });
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: null });
  assert.equal(calls.length, 0, '无凭据不产生出网流量');
  assert.equal(r.probe, null);
  assert.equal(r.qualified, false);
  assert.deepEqual(r.failedItems, ['cookie', 'resource_access', 'exit_health', 'isolation', 'node_isolation']);
});

test('r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过）', async (t) => {
  const port = await freedCandidatePort();
  if (port == null) {
    console.error('[r5 B1] 环境诊断：候选口全部被外部占用，监听不过分支跳过（集成退化分支覆盖）。');
    t.skip();
    return;
  }
  const { qualifier, calls } = qualifierWith(async () => {
    throw new Error('must not be called');
  });
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: 'PHPSESSID=sid-ok-1' });
  assert.equal(calls.length, 0);
  assert.equal(r.qualified, false);
});

// ── E12（seq 239）：节点互异与出口互异并列——IP 不同不能证明节点不同 ──

test('E12 两口共享同一上游节点：nodeIsolation=false → 整口不合格（IP 互异不替代节点互异）', async (t) => {
  const [portA, portB, portC] = await heldListeners(t, 3);
  const { pool, qualifier } = qualifierWith(
    async () => ({ ok: true, uid: '777', username: '777' }),
    { nodeRefs: () => new Map([[portA, 'same-node'], [portB, 'same-node'], [portC, 'node-c']]) },
  );
  pool.setExitMapping(portA, 'exit-a'); // 出口 IP 互异
  pool.setExitMapping(portB, 'exit-b');
  pool.setExitMapping(portC, 'exit-c');
  const a = await qualifier.qualifyPort({ port: portA, accountUid: 'u1', cookies: 'PHPSESSID=a' });
  assert.equal(a.qualified, false);
  assert.deepEqual(a.failedItems, ['node_isolation'], '共享上游节点 → 双方都不成立');
  const c = await qualifier.qualifyPort({ port: portC, accountUid: 'u3', cookies: 'PHPSESSID=c' });
  assert.equal(c.qualified, true, '节点别名唯一 → 节点互异成立');
  assert.deepEqual(c.failedItems, []);
});

test('E12 节点身份未知（无别名）：nodeIsolation=null → 不合格并暂停（不以出口 IP 推断节点）', async (t) => {
  const [port] = await heldListeners(t, 1);
  const { pool, qualifier } = qualifierWith(
    async () => ({ ok: true, uid: '777', username: '777' }),
    { nodeRefs: () => new Map() },
  );
  pool.setExitMapping(port, 'exit-known');
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: 'PHPSESSID=sid-ok-1' });
  assert.equal(r.qualified, false);
  assert.deepEqual(r.failedItems, ['node_isolation']);
});
