// §11 行 10（seq 92/93/94/818/821/1083/1084）：端口选口→实际转发→观察。
// 7911—7918＝8 个本地转发代理监听（测试 helper，真实 socket），fake-pixiv 源站另立端口；
// 分配（port-pool 选中口）→传输（监听转发日志）→源站请求日志（路径＋Cookie）→适配器解析。
// 不 mock、不连真实站点、不用生产凭据。判定面单元测试见 tests/unit/platform/port-pool.test.js。
// 环境自适应（R09-PORT-01「实际可用数可能少于8」的产品语义）：候选口被外部进程占用时＝
// 监听核验不过（listener:false），按实际自持监听数执行全链断言；自持数不足的场景输出诊断行
// 并只执行退化断言（不虚装跳过——诊断行进入施工报告 §8 行 10 结果）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { fakePixiv } from './_fixture.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { outcomeFromResponse } from '../../../src/server/platform/failure.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import { coolDown } from '../../unit/platform/port-pool-helpers.js';

// 固定端口转发监听（绝对形态 GET——undici ProxyAgent 对明文目标直接以绝对 URI 请求代理）。
// up=false 模拟「监听拒连」（先 listen 再 close，保证端口形态与活监听一致）。
async function portListener(t, port, origin, { up = true } = {}) {
  const state = { forward: [], closed: false };
  const server = http.createServer((req, res) => {
    const target = new URL(req.url);
    state.forward.push({ path: target.pathname + target.search, at: Date.now() });
    const proxyReq = http.request(
      {
        host: origin.hostname,
        port: origin.port,
        path: target.pathname + target.search,
        method: req.method,
        headers: { ...req.headers, host: origin.host },
      },
      (pr) => {
        res.writeHead(pr.statusCode ?? 502, pr.headers);
        pr.pipe(res);
      },
    );
    proxyReq.on('error', () => {
      try {
        res.writeHead(502);
        res.end();
      } catch {
        /* 已销毁 */
      }
    });
    req.pipe(proxyReq);
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  const close = () => {
    if (state.closed) return Promise.resolve();
    state.closed = true;
    return new Promise((r) => server.close(r));
  };
  if (!up) await close();
  t.after(close);
  return { port, state, close };
}

const FULL = {
  listener: true,
  cookieAccountUid: 'u1',
  resourceAccess: true,
  exitHealth: true,
  isolation: true,
  cooldownClear: true,
};

function fakeClock(start = 1_000_000) {
  const clock = { t: start };
  clock.now = () => clock.t;
  clock.advance = (ms) => {
    clock.t += ms;
  };
  return clock;
}

// 每例独立环境：假源站 + 8 口绑定尝试 + 端口池（注入时钟）。
// 绑定失败（EADDRINUSE）＝候选口被外部进程占用→监听核验不过（六项资格之 listener）。
async function setup(t) {
  const fakeP = await fakePixiv(t);
  const origin = new URL(fakeP.origin);
  const owned = [];
  const taken = [];
  for (const port of LIMITS.PORT_CANDIDATES) {
    try {
      owned.push(await portListener(t, port, origin));
    } catch (err) {
      if (err?.code === 'EADDRINUSE') taken.push(port);
      else throw err;
    }
  }
  const pool = createPortPool({ now: fakeClock().now });
  for (const l of owned) pool.setQualification(l.port, FULL);
  for (const p of taken) pool.setQualification(p, { ...FULL, listener: false });
  if (taken.length > 0) {
    console.error(`[行10] 环境诊断：候选口 ${taken.join(',')} 已被外部进程占用（本机 verge-mihomo 代理内核），按监听核验不过降级；全链断言在自持监听 [${owned.map((l) => l.port).join(',')}] 上执行。`);
  }
  return { fakeP, owned, taken, pool };
}

const image = (over = {}) => ({ kind: 'image', category: 'cover', tier: 'background', accountUid: 'u1', batchCount: 0, ...over });

// 退化断言（场景自持监听不足时执行；R09-PORT-01「实际可用数可能少于8」）：
// 占用口监听核验不过→永不授予；申请留置、取消交既有退避。
async function degradedOnly(env, need, scene) {
  console.error(`[行10] 场景「${scene}」需自持监听 ${need} 个，本机 ${env.owned.length} 个——全链分支未执行，仅执行退化断言。`);
  const h = env.pool.acquire(image());
  let resolved = false;
  h.wait.then(() => {
    resolved = true;
  }, () => {});
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false);
  assert.equal(h.cancel(), true);
  await assert.rejects(h.wait, { code: 'cancelled' });
}

async function attempt(pool, task, url, { headers } = {}) {
  const g = await pool.acquire(task).wait;
  const res = await httpGet(url, { timeoutMs: 3000, headers, egress: { kind: 'port', port: g.port } });
  g.release();
  return { port: g.port, res, outcome: outcomeFromResponse(res) };
}

test('行10(a) 选口→转发→源站链真实发生；无 Cookie→资格不过', async (t) => {
  const env = await setup(t);
  if (env.owned.length < 2) return degradedOnly(env, 2, 'a 选口转发链');
  const [main, backup] = env.owned;
  // 六项资格之 Cookie 缺失：main 不合格，失败项可见
  const r = env.pool.setQualification(main.port, { ...FULL, cookieAccountUid: '' });
  assert.equal(r.qualified, false);
  assert.deepEqual(r.failedItems, ['cookie']);
  // 分配只落在合格口 backup；经该监听转发至源站；源站请求日志与转发日志一致
  const { port, res, outcome } = await attempt(env.pool, image(), `${env.fakeP.origin}/login.php`);
  assert.equal(port, backup.port);
  assert.equal(outcome, 'ok');
  assert.equal(backup.state.forward.length, 1);
  assert.equal(main.state.forward.filter((f) => f.path === '/login.php').length, 0); // 不合格口零转发
  assert.equal(env.fakeP.requests.at(-1).path, '/login.php');
});

test('行10(b) 同受限出口（两监听同一上游标记）不并选主备', async (t) => {
  const env = await setup(t);
  if (env.owned.length < 3) return degradedOnly(env, 3, 'b 同受限出口');
  const [main, twin, other] = env.owned;
  env.pool.setExitMapping(main.port, 'up-A');
  env.pool.setExitMapping(twin.port, 'up-A'); // 与主口同一受限出口
  await main.close(); // 主口监听拒连
  const res = await httpGet(`${env.fakeP.origin}/login.php`, { timeoutMs: 3000, egress: { kind: 'port', port: main.port } });
  const outcome = outcomeFromResponse(res);
  assert.equal(outcome, 'connection'); // 出口故障（监听拒连）
  const next = env.pool.switchPort({ port: main.port, outcome, tried: [main.port], accountUid: 'u1' });
  assert.equal(next.allowed, true);
  assert.equal(next.next, other.port); // 跳过同受限出口的 twin，不为凑数参与
  // 备口实际转发走通
  const g = await env.pool.acquire(image()).wait;
  assert.equal(g.port, other.port);
  const res2 = await httpGet(`${env.fakeP.origin}/login.php`, { timeoutMs: 3000, egress: { kind: 'port', port: g.port } });
  g.release();
  assert.equal(outcomeFromResponse(res2), 'ok');
  assert.equal(twin.state.forward.length, 0); // twin 全程零转发
});

test('行10(c) 部分监听拒连→重登记资格后只在可用口内选', async (t) => {
  const env = await setup(t);
  if (env.owned.length < 4) return degradedOnly(env, 4, 'c 部分拒连');
  const [dead1, dead2, ...alive] = env.owned;
  await dead1.close();
  await dead2.close();
  // 调用方按请求时刻重新核验（六项之监听项）
  env.pool.setQualification(dead1.port, { ...FULL, listener: false });
  env.pool.setQualification(dead2.port, { ...FULL, listener: false });
  for (let i = 0; i < alive.length; i++) {
    const { port, outcome } = await attempt(env.pool, image(), `${env.fakeP.origin}/login.php`);
    assert.equal(outcome, 'ok');
    assert.notEqual(port, dead1.port);
    assert.notEqual(port, dead2.port);
  }
  assert.equal(dead1.state.forward.length, 0);
  assert.equal(dead2.state.forward.length, 0);
});

test('行10(d) 429→该请求不重发他口、按 Retry-After 冷却', async (t) => {
  const env = await setup(t);
  if (env.owned.length < 2) return degradedOnly(env, 2, 'd 429 冷却');
  const [main, spare] = env.owned;
  for (const l of env.owned.slice(1)) env.pool.setQualification(l.port, { ...FULL, cookieAccountUid: '' }); // 只留 main 合格
  env.fakeP.state.status429 = true;
  const first = await attempt(env.pool, image(), `${env.fakeP.origin}/ajax/illust/1`);
  assert.equal(first.port, main.port);
  assert.equal(first.outcome, 'http_429');
  assert.equal(first.res.headers.retryAfter, '2');
  // 不重发他口：源站对该路径恰 1 次，spare 零转发
  assert.equal(env.fakeP.requests.filter((q) => q.path === '/ajax/illust/1').length, 1);
  assert.equal(spare.state.forward.length, 0);
  // 换口判定拒绝；冷却期内（Retry-After=2s）同口不参与分配
  assert.deepEqual(env.pool.switchPort({ port: first.port, outcome: first.outcome, tried: [first.port] }), {
    allowed: false,
    reason: 'rate_limit_cooldown_gm196',
  });
  await coolDown(env.pool, main.port, 2000, { accountUid: 'u1' });
  const blocked = env.pool.acquire(image());
  let resolved = false;
  blocked.wait.then(() => {
    resolved = true;
  }, () => {});
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(resolved, false);
  assert.equal(blocked.cancel(), true); // 交既有退避/重试，不虚报、不同轮齐射
});

test('行10(e) 主＋4 备全败→失败上抛，无第 5 备', async (t) => {
  const env = await setup(t);
  if (env.owned.length < 6) return degradedOnly(env, 6, 'e 主备耗尽');
  const [main, ...rest] = env.owned;
  for (const l of rest.slice(0, 4)) await l.close(); // 4 备拒连；其余自持监听活
  const tried = [main.port];
  const outcomes = [];
  let cur = main.port;
  for (;;) {
    const res = await httpGet(`${env.fakeP.origin}/login.php`, { timeoutMs: 3000, egress: { kind: 'port', port: cur } });
    const outcome = outcomeFromResponse(res);
    outcomes.push(outcome);
    const next = env.pool.switchPort({ port: cur, outcome, tried, accountUid: 'u1' });
    assert.equal(next.allowed, true);
    if (next.next == null) {
      assert.equal(next.reason, 'alternates_exhausted');
      break;
    }
    tried.push(next.next);
    cur = next.next;
  }
  assert.equal(tried.length, 5); // 主＋4 备
  assert.equal(outcomes.length, 5);
  assert.equal(outcomes.every((o) => o === 'connection'), true);
  assert.equal(rest.slice(4).every((l) => l.state.forward.length === 0), true); // 活口未被第 5 备触及
});

test('行10(f) 源站 403 与出口故障（监听拒连）分类可区分；403 不伪装为换口可解', async (t) => {
  const env = await setup(t);
  if (env.owned.length < 2) return degradedOnly(env, 2, 'f 403 vs 出口故障');
  const [main, dead] = env.owned;
  env.fakeP.state.illustStatus = { 9: 403 };
  const origin403 = await attempt(
    env.pool,
    image(),
    `${env.fakeP.origin}/ajax/illust/9`,
    { headers: { cookie: 'PHPSESSID=777_sid-ok-1' } },
  );
  assert.equal(origin403.outcome, 'http_403'); // 源站资源授权核验保留
  await dead.close();
  const exitFault = await httpGet(`${env.fakeP.origin}/login.php`, {
    timeoutMs: 3000,
    egress: { kind: 'port', port: dead.port },
  });
  assert.equal(outcomeFromResponse(exitFault), 'connection'); // 出口故障
  assert.notEqual(origin403.outcome, outcomeFromResponse(exitFault));
  assert.deepEqual(env.pool.switchPort({ port: main.port, outcome: 'http_403', tried: [main.port] }), {
    allowed: false,
    reason: 'not_a_switchable_failure',
  });
});
