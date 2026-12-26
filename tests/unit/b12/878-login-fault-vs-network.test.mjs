// B12 M1 F-03 / PF-050（seq 878）：登录失效、上游 403、连接不可达必须可判别，
// 且只有可信主页 404 才立账号主待办。
// 真实出面（三条都真）：
// 1) 真实 socket 平台桩提供 P 登录/鉴权端点（/ajax/user/<uid>/profile，与 login.js PROTOCOLS.P.verify
//    同一路径）与主页路径，返回真实状态行/响应头/正文；
// 2) 请求经生产唯一出网点 http-get.js（真实 fetch、真实响应头采集），不套假 fetch；
// 3) 主待办读写走真实 SQLite（临时库文件，migrate 后的真实 schema），并经真实 src/server/main.js
//    子进程的 /api/accounts/:id/faults 读面回读，不按文件名/字符串判「没立待办」。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { listenFree } from '../../integration/_listen.js';
import { openDatabase } from '../../../src/server/db.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { classifyOutcome, isConfirmedDeletion, outcomeFromResponse } from '../../../src/server/platform/failure.js';
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { faultsForAccount, homepageIssue, openIssuesFor, recordTrusted404 } from '../../../src/server/account-health/faults.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const MAIN = path.join(ROOT, 'src', 'server', 'main.js');
const ACCOUNT_ID = 1;
const UID_404 = '777';

async function freePort() {
  const probe = http.createServer();
  const port = await listenFree(probe);
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

// 真实平台桩：真实 http.Server + 真实 socket，只给字节与响应头，不替换任何被测判定。
async function startPlatformStub(t) {
  const server = http.createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://127.0.0.1');
    if (pathname === `/ajax/user/${UID_404}/profile`) {
      // P 登录/鉴权端点：无有效会话时源站回 200 + x-requires-login:1。
      res.writeHead(200, { 'x-requires-login': '1', 'x-account-uid': '', 'x-page-kind': 'login' });
      res.end('{"error":"login_required"}');
      return;
    }
    if (pathname === '/profile/P/login') {
      res.writeHead(200, { 'x-requires-login': '1', 'x-page-kind': 'login' });
      res.end('{"error":"login_required"}');
      return;
    }
    if (pathname === '/profile/P/restricted') {
      res.writeHead(403, { 'content-type': 'text/plain' });
      res.end('forbidden');
      return;
    }
    if (pathname === `/profile/P/${UID_404}`) {
      res.writeHead(404, { 'x-homepage': '1', 'x-page-kind': 'profile' });
      res.end('not found');
      return;
    }
    res.writeHead(500);
    res.end('unexpected_path');
  });
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    return new Promise((resolve) => server.close(resolve));
  });
  return `http://127.0.0.1:${port}`;
}

// 连接不可达：取一个刚释放的回环端口，真实请求得到 ECONNREFUSED。
async function unreachableBase() {
  return `http://127.0.0.1:${await freePort()}`;
}

// 真实应用进程：src/server/main.js 子进程 + 真实临时数据目录 + 真实监听端口（与 862 同一启动方式）。
async function startApp(t, dir) {
  const port = await freePort();
  const child = spawn(process.execPath, [MAIN], {
    cwd: ROOT,
    env: {
      ...process.env,
      R275_DATA_DIR: dir,
      R275_LIBRARY_ROOT: path.join(dir, 'library'),
      R275_PORT: String(port),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const handle = { base: `http://127.0.0.1:${port}`, dbFile: path.join(dir, 'r275.db'), db: null };
  const exited = new Promise((resolve) => child.once('exit', resolve));
  t.after(async () => {
    handle.db?.close();
    if (child.exitCode == null) child.kill();
    await exited;
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  let log = '';
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`真实服务 30s 内未监听：${log}`)), 30000);
    const onData = (chunk) => {
      log += chunk;
      if (log.includes('访问地址')) {
        clearTimeout(timer);
        resolve();
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    void exited.then((code) => {
      clearTimeout(timer);
      reject(new Error(`真实服务提前退出 code=${code}：${log}`));
    });
  });
  return handle;
}

// 主待办读面：真实进程的真实 /api，读真实 SQLite。
async function readFaultsViaApp(app) {
  const res = await fetch(`${app.base}/api/accounts/${ACCOUNT_ID}/faults`);
  assert.equal(res.status, 200, '真实 /api 读面可用');
  return (await res.json()).faults;
}

test('878 真实登录失效／上游 403／连接不可达三类响应标签互异，且都不立主待办', async (t) => {
  const stubBase = await startPlatformStub(t);
  const unreachable = await unreachableBase();
  const app = await startApp(t, fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-878-a-')));
  app.db = openDatabase(app.dbFile);
  const services = createAccountHealthServices({ db: app.db, baseUrl: stubBase, publish: () => {} });
  const offlineServices = createAccountHealthServices({ db: app.db, baseUrl: unreachable, publish: () => {} });

  // 真实请求：P 登录/鉴权端点、上游 403、关闭端口。
  const loginObs = await httpGet(`${stubBase}/ajax/user/${UID_404}/profile`);
  const forbiddenObs = await httpGet(`${stubBase}/profile/P/restricted`);
  const networkObs = await httpGet(`${unreachable}/profile/P/${UID_404}`);

  // 真实响应关键字段实测值。
  assert.deepEqual(
    { status: loginObs.status, requiresLogin: loginObs.headers.requiresLogin, errorKind: loginObs.errorKind, body: loginObs.body },
    { status: 200, requiresLogin: true, errorKind: null, body: '{"error":"login_required"}' },
  );
  assert.deepEqual(
    { status: forbiddenObs.status, requiresLogin: forbiddenObs.headers.requiresLogin, body: forbiddenObs.body },
    { status: 403, requiresLogin: false, body: 'forbidden' },
  );
  assert.deepEqual(
    { ok: networkObs.ok, status: networkObs.status, errorKind: networkObs.errorKind, body: networkObs.body },
    { ok: false, status: 0, errorKind: 'connection', body: '' },
  );

  // 同一批真实响应经唯一映射得到三个互异标签；三路都只是临时故障，不构成永久置失效。
  const labels = {
    login: outcomeFromResponse(loginObs),
    forbidden: outcomeFromResponse(forbiddenObs),
    network: outcomeFromResponse(networkObs),
  };
  assert.deepEqual(labels, { login: 'requires_login', forbidden: 'http_403', network: 'connection' });
  assert.equal(new Set(Object.values(labels)).size, 3, '三类互异');
  for (const label of Object.values(labels)) {
    assert.equal(classifyOutcome(label), 'temporary', `${label} 属临时故障`);
    assert.equal(isConfirmedDeletion(label), false, `${label} 不得进入永久置失效`);
  }

  // 真实探活链（runProbe → classifyObservation → recordTrusted404 → 真实库）：三类都不立主待办。
  await services.runner.runProbe({ accountId: ACCOUNT_ID, platform: 'P', accountUid: 'login' });
  await services.runner.runProbe({ accountId: ACCOUNT_ID, platform: 'P', accountUid: 'restricted' });
  await offlineServices.runner.runProbe({ accountId: ACCOUNT_ID, platform: 'P', accountUid: UID_404 });
  assert.deepEqual(openIssuesFor(services.repo.getFaultState(), ACCOUNT_ID), []);
  assert.equal(
    app.db.prepare("SELECT COUNT(*) AS n FROM account_fault WHERE account_id = ? AND kind = ? AND state = 'open'").get(ACCOUNT_ID, 'homepage_404').n,
    0,
  );
  assert.deepEqual(await readFaultsViaApp(app), [], '真实进程读面：主待办为空');

  // 非可信结果交给唯一归并入口也不建主待办：输入状态取自真实库，trusted 取自真实响应的真实判定。
  for (const item of [
    { uid: 'login', obs: loginObs, baseUrl: stubBase },
    { uid: 'restricted', obs: forbiddenObs, baseUrl: stubBase },
    { uid: UID_404, obs: networkObs, baseUrl: unreachable },
  ]) {
    const { verdict } = await classifyObservation(item.obs, { platform: 'P', accountUid: item.uid, baseUrl: item.baseUrl });
    assert.equal(verdict, 'uncertain', `${item.uid} 判为不确定`);
    const gate = recordTrusted404(services.repo.getFaultState(), {
      accountId: ACCOUNT_ID,
      kind: 'homepage_404',
      at: 1,
      trusted: verdict === 'still_not_recovered',
    });
    assert.equal(gate.created, false);
    assert.deepEqual(openIssuesFor(gate.state, ACCOUNT_ID), []);
  }
});

test('878 真实可信主页 404 才立账号主待办；登录/403/连接三路不混入同一故障', async (t) => {
  const stubBase = await startPlatformStub(t);
  const unreachable = await unreachableBase();
  const app = await startApp(t, fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-878-b-')));
  app.db = openDatabase(app.dbFile);
  const services = createAccountHealthServices({ db: app.db, baseUrl: stubBase, publish: () => {} });
  const offlineServices = createAccountHealthServices({ db: app.db, baseUrl: unreachable, publish: () => {} });

  // 真实主页 404 响应（与三类故障互异的第四类标签）。是否主页由请求目标给出，不读响应头。
  const homeObs = await httpGet(`${stubBase}/profile/P/${UID_404}`);
  assert.deepEqual(
    { status: homeObs.status, body: homeObs.body },
    { status: 404, body: 'not found' },
  );
  assert.equal(outcomeFromResponse(homeObs), 'http_404');

  // 真实探活链：可信主页 404 立一条主待办。
  await services.runner.runProbe({ accountId: ACCOUNT_ID, platform: 'P', accountUid: UID_404 });
  const before = services.repo.getFaultState();
  assert.deepEqual(openIssuesFor(before, ACCOUNT_ID), [homepageIssue(ACCOUNT_ID)]);
  assert.equal(before.events.filter((event) => event.eventType === '404').length, 1);

  // 三路真实故障再来一次：主待办保持原状态，不新增、不混成同一故障。
  await services.runner.runProbe({ accountId: ACCOUNT_ID, platform: 'P', accountUid: 'login' });
  await services.runner.runProbe({ accountId: ACCOUNT_ID, platform: 'P', accountUid: 'restricted' });
  await offlineServices.runner.runProbe({ accountId: ACCOUNT_ID, platform: 'P', accountUid: UID_404 });
  const after = services.repo.getFaultState();
  assert.deepEqual(openIssuesFor(after, ACCOUNT_ID), openIssuesFor(before, ACCOUNT_ID));
  assert.deepEqual(faultsForAccount(after, ACCOUNT_ID).map((fault) => fault.kind), ['homepage_404']);
  assert.equal(after.events.filter((event) => event.eventType === '404').length, 1);
  assert.deepEqual(
    (await readFaultsViaApp(app)).map((fault) => [fault.issue, fault.kind, fault.state]),
    [[homepageIssue(ACCOUNT_ID), 'homepage_404', 'open']],
    '真实进程读面：仍只有这一条主页故障主待办',
  );
});
