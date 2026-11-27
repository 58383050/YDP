// r5 B1 集成：端口六项资格生产核验链（真实池＋真实 login.verifySession＋真实 http-get 出网
// 链路＋真实监听/转发/源站 socket，不 mock）。探测＝既有权威会话校验经该口 egress 发起，
// 目标资源＝PROTOCOLS.P 验证路径（/ajax/user/:uid/profile），robots.txt 不再作授权证据。
// 判据（r5 B1）：真实出口事实本批不可得 → isolation=null → 整口如实不合格（含正链）；
// 未取得响应（连接失败/异常）不得转为合格；无凭据不出网。
// 环境自适应同行10：候选口被外部进程占用（本机 verge-mihomo）＝监听核验不过，探测分支
// 在自持监听上执行并输出诊断行；无凭据分支与环境无关，恒执行。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { listenFree } from '../_listen.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createPortQualifier } from '../../../src/server/platform/port-qualification.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import { fakePixiv, testLauncher } from './_fixture.js';

// 固定端口转发监听（同行10 同型：绝对形态 GET——undici ProxyAgent 对明文目标直接以绝对 URI 请求代理）。
async function portListener(t, port, originUrl) {
  const origin = new URL(originUrl);
  const state = { forward: [] };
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
  t.after(() => new Promise((r) => server.close(r)));
  return { port, state };
}

// 绑定尝试：EADDRINUSE＝候选口被外部进程占用（监听核验不过）。转发目标＝假源站。
async function ownListeners(t, originUrl) {
  const owned = [];
  const taken = [];
  for (const port of LIMITS.PORT_CANDIDATES) {
    try {
      owned.push(await portListener(t, port, originUrl));
    } catch (err) {
      if (err?.code === 'EADDRINUSE') taken.push(port);
      else throw err;
    }
  }
  return { owned, taken };
}

async function loginAndWait(login) {
  const flow = login.startLogin('P');
  for (let i = 0; i < 200; i++) {
    const snap = login.getFlow(flow.flowId);
    if (snap.status === 'success' || snap.status === 'failed') return snap;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error('login flow did not settle');
}

// 已登录环境：临时真库＋假 Pixiv＋真实 login（真实校验链）→ 返回会话 Cookie。
async function loggedInEnv(t) {
  const fakeP = await fakePixiv(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-qual-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?').run(fakeP.origin, 'P');
  const repo = createAccountRepository(db);
  const login = createAccountLogin({
    db,
    repo,
    credentialKey: 'test-key',
    publish: () => {},
    now: () => Date.now(),
    browserLauncher: testLauncher(fakeP, null),
    dataDir: dir,
    pollMs: 10,
  });
  const snap = await loginAndWait(login);
  assert.equal(snap.status, 'success');
  return { fakeP, db, login, cookies: login.cookiesFor('P', '777') };
}

test('r5 B1 集成：无凭据端口不合格、不出网；池拒绝授予（no_eligible_port）', async (t) => {
  const { fakeP } = await loggedInEnv(t);
  const pool = createPortPool();
  const qualifier = createPortQualifier({ pool, verifySession: (async () => { throw new Error('must not be called'); }) });
  const hitsBefore = fakeP.requests.length;
  for (const port of LIMITS.PORT_CANDIDATES) {
    const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies: null });
    assert.equal(r.qualified, false, `端口 ${port} 无凭据不得合格`);
    // 239/E12：节点互异是独立资格项——无节点身份证据同样不合格。
    assert.deepEqual(r.failedItems, ['cookie', 'resource_access', 'exit_health', 'isolation', 'node_isolation']);
  }
  assert.equal(fakeP.requests.length, hitsBefore, '无凭据不产生出网探测');
  const out = await pool.run(
    { kind: 'ajax', category: 'catalog', tier: 'background', accountUid: '777', batchCount: 0 },
    async () => {
      throw new Error('must not be called');
    },
  );
  assert.equal(out.outcome, 'no_eligible_port');
});

test('r5 B1 集成：正链探测经该口抵达真实验证路径——Cookie 有效/资源授权/出口健康真实成立，唯 isolation=null 如实不合格', async (t) => {
  const { fakeP, login, cookies } = await loggedInEnv(t);
  const { owned, taken } = await ownListeners(t, fakeP.origin);
  if (taken.length > 0) {
    console.error(`[行10-补] 环境诊断：候选口 ${taken.join(',')} 被外部进程占用，探测分支在自持监听 [${owned.map((l) => l.port).join(',')}] 上执行。`);
  }
  const pool = createPortPool();
  const qualifier = createPortQualifier({ pool, verifySession: login.verifySession });
  if (owned.length === 0) {
    console.error('[行10-补] 无自持监听：探测全链分支未执行，仅执行退化断言（无凭据不合格）。');
    const r = await qualifier.qualifyPort({ port: LIMITS.PORT_CANDIDATES[0], accountUid: '777', cookies: null });
    assert.equal(r.qualified, false);
    return;
  }
  const port = owned[0].port;
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies });
  assert.equal(r.probe, 'ok', '探测＝既有权威会话校验经口发起，身份核对通过');
  assert.deepEqual(r.failedItems, ['isolation'], '真实出口事实本批不可得 → isolation=null（r5 B1-3）');
  assert.equal(r.qualified, false, '六项未全部真实核验成立前不得合格——不得以端口号冒充出口');
  assert.deepEqual(
    owned[0].state.forward.map((f) => f.path),
    ['/ajax/user/777/profile'],
    '探测＝目标资源验证路径，经该口真实转发',
  );
  assert.equal(
    fakeP.requests.some((h) => h.path === '/ajax/user/777/profile'),
    true,
    '源站收到带 Cookie 的目标资源请求',
  );
  // 池消费：未全部核验成立 → 该口不参与分配（如实降级，不为能跑放行）
  const out = await pool.run(
    { kind: 'ajax', category: 'catalog', tier: 'background', accountUid: '777', batchCount: 0 },
    async () => {
      throw new Error('must not be called');
    },
  );
  assert.equal(out.outcome, 'no_eligible_port');
});

test('r6 R3-B01 集成：出口事实登记后隔离经池读链真实成立——整链合格、池授予、fn 经该口执行', async (t) => {
  const { fakeP, login, cookies } = await loggedInEnv(t);
  const { owned } = await ownListeners(t, fakeP.origin);
  if (owned.length === 0) {
    console.error('[r6 R3-B01] 无自持监听：正链合格分支未执行（退化断言已由无凭据分支覆盖）。');
    return;
  }
  const pool = createPortPool();
  const qualifier = createPortQualifier({ pool, verifySession: login.verifySession });
  const port = owned[0].port;
  // 出口事实登记（唯一登记口 setExitMapping；生产供给方＝B04 观测，此处以真实 socket 链路登记）
  pool.setExitMapping(port, 'observed-exit-int');
  const r = await qualifier.qualifyPort({ port, accountUid: '777', cookies });
  assert.equal(r.probe, 'ok');
  assert.deepEqual(r.failedItems, [], '六项证据全部真实核验成立（隔离经 exitSharedWithOtherAccount 读链）');
  assert.equal(r.qualified, true, '登记出口后整口合格——隔离判定有真实生产读链，非测试专用面');
  // 池消费正链：合格口参与分配，fn 经该口执行
  let probeEgress = null;
  const out = await pool.run(
    { kind: 'ajax', category: 'catalog', tier: 'background', accountUid: '777', batchCount: 0 },
    async (egress) => {
      probeEgress = egress;
      return { outcome: 'ok' };
    },
  );
  assert.equal(out.ok, true);
  assert.equal(out.port, port);
  assert.deepEqual(probeEgress, { kind: 'port', port }, '任务经该合格口的池内 egress 通道执行');
});

test('r5 B1 集成：requires_login（真实通道）→ 响应抵达但 Cookie 判无效；429 → cooldownClear=false', async (t) => {
  const { fakeP, login, cookies } = await loggedInEnv(t);
  const { owned } = await ownListeners(t, fakeP.origin);
  if (owned.length === 0) {
    console.error('[行10-补] 无自持监听：requires_login/429 真实通道分支未执行（退化断言已由无凭据分支覆盖）。');
    return;
  }
  const pool = createPortPool();
  const qualifier = createPortQualifier({ pool, verifySession: login.verifySession });
  const port = owned[0].port;
  // requires_login：假源站拒绝会话（x-requires-login:1，与生产无效 Cookie 同型）
  fakeP.state.mode = 'nologin';
  let r = await qualifier.qualifyPort({ port, accountUid: '777', cookies });
  assert.equal(r.probe, 'requires_login');
  assert.deepEqual(r.failedItems, ['cookie', 'resource_access', 'isolation']);
  assert.equal(r.qualified, false);
  // 429：带 Retry-After 的真实限流响应 → 已授权但冷却不成立
  fakeP.state.mode = 'ok';
  fakeP.state.profile429 = true;
  r = await qualifier.qualifyPort({ port, accountUid: '777', cookies });
  assert.equal(r.probe, 'status_429');
  assert.deepEqual(r.failedItems, ['cookie', 'isolation', 'cooldown']);
  assert.equal(r.qualified, false);
});
