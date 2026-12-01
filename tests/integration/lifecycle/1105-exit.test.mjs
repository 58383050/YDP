import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { EventEmitter, once } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
// 静态导入也让真实库在启动器用例替换 fs.existsSync 之前装载完。
import { CdpBrowser, ChromeLauncher } from 'puppeteer-core';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { listenFree } from '../_listen.js';
import { browser, compose, loginEnv, queueImport, realImport, serve, until } from './_exit-fixture.mjs';

async function freePort() {
  const server = http.createServer();
  const port = await listenFree(server);
  await new Promise((resolve) => server.close(resolve));
  return port;
}

test('1105 确认退出后真实后端进程结束、前端推送流断开，且不被自动拉起', { timeout: 30000 }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'exit-1105-'));
  const port = await freePort();
  const child = spawn(process.execPath, ['src/server/main.js'], {
    env: {
      ...process.env,
      R275_PORT: String(port),
      R275_DATA_DIR: path.join(dir, 'data'),
      R275_LIBRARY_ROOT: path.join(dir, 'library'),
      R275_CREDENTIAL_KEY: 'test-only-key',
    },
    stdio: 'ignore',
  });
  const exited = once(child, 'exit');
  t.after(async () => {
    if (child.exitCode === null) {
      child.kill();
      await exited;
    }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const base = `http://127.0.0.1:${port}`;
  const healthy = () => fetch(`${base}/api/health`).then(({ ok }) => ok, () => false);
  for (let i = 0; i < 100 && !(await healthy()); i += 1) await delay(100);
  assert.equal(await healthy(), true, '服务未就绪');

  const session = await fetch(`${base}/api/artist-panel/stream`);
  const drained = session.text().then(() => 'ended', () => 'ended');
  const response = await fetch(`${base}/api/exit`, { method: 'POST' });
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal((await exited)[0], 0);
  assert.equal(await drained, 'ended');
  await delay(1500);
  assert.equal(await healthy(), false);
});

// [选择] 登录域以 shutdown() 暴露「关闭本应用自建受控浏览器」，退出链在报完成前等待它。
test('1105 退出时登录域关闭自建受控浏览器并结束在途登录', async (t) => {
  const handle = browser();
  const login = loginEnv(t, async () => handle);
  assert.equal(typeof login.shutdown, 'function', '登录域没有退出清理口');
  const { flowId } = login.startLogin('P');
  await delay(0);
  await login.shutdown();
  assert.equal(handle.closed, 1);
  assert.equal(login.getFlow(flowId).status, 'failed');
});

test('1105 浏览器仍在启动时退出，清理须等启动完成并关闭它', async (t) => {
  const handle = browser();
  let launched;
  const login = loginEnv(t, () => new Promise((resolve) => { launched = resolve; }));
  assert.equal(typeof login.shutdown, 'function', '登录域没有退出清理口');
  login.startLogin('P');
  let done = false;
  const closing = Promise.resolve(login.shutdown()).then(() => { done = true; });
  await delay(0);
  assert.equal(done, false);
  launched(handle);
  await closing;
  assert.equal(handle.closed, 1);
});

test('1105 登录校验在途时退出，迟到的通过结果不再落盘也不激活', async (t) => {
  let release;
  let requested;
  const arrived = new Promise((resolve) => { requested = resolve; });
  const site = http.createServer((req, res) => {
    release = () => res.end(JSON.stringify({ id: '7', name: 'n' }));
    requested();
  });
  const port = await listenFree(site);
  t.after(() => {
    site.closeAllConnections();
    site.close();
  });
  const handle = browser();
  handle.cookies = async () => 'session=1';
  const db = openDatabase(':memory:');
  migrate(db);
  db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'D'").run(`http://127.0.0.1:${port}`);
  const repo = createAccountRepository(db);
  let saved = 0;
  const login = createAccountLogin({
    db,
    repo: { ...repo, saveCredential: () => { saved += 1; } },
    credentialKey: 'test-only-key',
    publish: () => {},
    dataDir: os.tmpdir(),
    pollMs: 10,
    browserLauncher: async () => handle,
  });
  t.after(() => db.close());
  const { flowId } = login.startLogin('D');
  await arrived;
  await login.shutdown();
  release();
  await delay(100);
  assert.equal(handle.closed, 1);
  assert.equal(saved, 0);
  assert.equal(login.holdsSession('D', '7'), false);
  assert.equal(login.getFlow(flowId).status, 'failed');
});

test('1105 退出清理开始后不再拉起新的受控浏览器', async (t) => {
  let launches = 0;
  const login = loginEnv(t, async () => {
    launches += 1;
    return browser();
  });
  await login.shutdown();
  assert.throws(() => login.startLogin('P'), { message: 'app_exiting', status: 503 });
  assert.equal(launches, 0);
});

test('1105 启动中的登录流程先被停用取消，退出仍等其窗口关闭', async (t) => {
  const handle = browser();
  let launched;
  const login = loginEnv(t, () => new Promise((resolve) => { launched = resolve; }));
  login.startLogin('P');
  login.cancelFlow('P');
  let done = false;
  const closing = login.shutdown().then(() => { done = true; });
  await delay(0);
  assert.equal(done, false);
  launched(handle);
  await closing;
  assert.equal(handle.closed, 1);
});

const importState = async (call) => (await call('/api/import/status', undefined, 'GET'))[1].state;

test('1105 关窗失败后可照常使用：登录、导入与日备未停，排队导入不在退出途中开跑也不被撤销', async (t) => {
  let busy = true;
  let refuse;
  const handle = browser();
  handle.close = () => (refuse ? Promise.resolve() : new Promise((_, reject) => { refuse = reject; }));
  const login = loginEnv(t, async () => handle);
  const { db, importDomain, file } = realImport(t, { isBusy: () => busy });
  let stops = 0;
  const { call, exit, server } = await serve(t, login, { db, importDomain, stopDaily: () => { stops += 1; } });

  await queueImport(call, file);
  assert.equal((await call('/api/platform/login', { platform: 'P' }))[0], 200);
  const first = call('/api/exit');
  await until(() => refuse);
  busy = false;
  await delay(150); // 超过导入唤醒周期
  assert.equal(await importState(call), 'queued', '退出途中排队导入开跑了');
  refuse(new Error('close_refused'));
  assert.deepEqual(await first, [500, { ok: false, error: 'close_refused' }]);
  assert.equal(server.listening, true);
  assert.equal(exit.code, null);
  assert.equal(stops, 0, '日备被停了');

  await until(async () => (await importState(call)) === 'done');
  assert.equal((await call('/api/platform/login', { platform: 'P' }))[0], 200);
  assert.equal((await call('/api/import/prepare', { file }))[0], 200);

  assert.deepEqual(await call('/api/exit'), [200, { ok: true }]);
  assert.equal(stops, 1);
  assert.equal(importDomain.isImportPending(), false);
  assert.equal(server.listening, false);
  await delay(20);
  assert.equal(exit.code, 0);
});

test('1105 退出响应先等受控浏览器关闭，再停日备、等导入，全部完成后才写出', async (t) => {
  const steps = [];
  let closed;
  let imported;
  const handle = browser();
  handle.close = () => {
    steps.push('browser-closing');
    return new Promise((resolve) => { closed = resolve; });
  };
  const platformLogin = loginEnv(t, async () => handle);
  const routes = compose(t, platformLogin, {
    stopDaily: () => steps.push('backup-stopped'),
    importShutdown: () => {
      steps.push('import-closing');
      return new Promise((resolve) => { imported = resolve; });
    },
  }, {
    getServer: () => ({ close: () => steps.push('server-closed') }),
    getInflight: () => 1,
  });
  platformLogin.startLogin('P');
  await delay(0);
  let reply = null;
  const res = {
    writeHead: () => {},
    end: (body) => { reply = JSON.parse(body); },
    on: () => {}, // 不触发 finish：真实回调会结束进程
  };
  const exiting = routes.find((route) => route.path === '/api/exit').handler({ res });
  await delay(0);
  assert.deepEqual(steps, ['browser-closing']);
  assert.equal(reply, null, '浏览器未关完就报了完成');
  closed();
  await delay(0);
  assert.deepEqual(steps, ['browser-closing', 'backup-stopped', 'import-closing']);
  assert.equal(reply, null, '导入未清理完就报了完成');
  imported();
  await exiting;
  assert.deepEqual(reply, { ok: true });
  assert.equal(steps.at(-1), 'server-closed');
});

test('1105 停用时关窗失败的旧流程，退出时重新关闭', async (t) => {
  const handle = browser();
  handle.close = async () => {
    handle.closed += 1;
    if (handle.closed === 1) throw new Error('close_failed');
  };
  const login = loginEnv(t, async () => handle);
  login.startLogin('P');
  login.cancelFlow('P');
  await delay(0);
  await login.shutdown();
  assert.equal(handle.closed, 2);
});

// 本应用自有浏览器进程的替身（ChildProcess 的退出事实与 kill）；end() 由用例决定何时结束。
function ownedProcess({ refusals = 0 } = {}) {
  const child = Object.assign(new EventEmitter(), {
    exitCode: null,
    signalCode: null,
    kills: 0,
    kill() {
      child.kills += 1;
      if (child.kills > refusals) return true;
      child.emit('error', Object.assign(new Error('kill EPERM'), { code: 'EPERM' }));
      return false;
    },
    end() {
      child.signalCode = 'SIGTERM';
      child.emit('exit', null, 'SIGTERM');
    },
  });
  return child;
}

// 生产 puppeteerLauncher 与 puppeteer-core 入口原样执行，只有安装版 ChromeLauncher.launch
// 在本用例内交出受控浏览器；t.mock 随用例结束还原，浏览器对象不进任何模块级位置。
function useBrowser(t, chrome) {
  t.mock.method(ChromeLauncher.prototype, 'launch', async () => chrome);
  t.mock.method(fs, 'existsSync', () => true);
  return loginEnv(t); // 缺省启动器＝生产实现
}

// 浏览器正常关闭时进程随 close 结束。
function launchedChrome(t, { goto, pages, closeFailures = 0 }) {
  const child = ownedProcess();
  const chrome = {
    closed: 0,
    process: () => child,
    pages: pages ?? (async () => [{ goto }]),
    close: async () => {
      chrome.closed += 1;
      if (chrome.closed <= closeFailures) throw new Error('close_failed');
      child.end();
    },
  };
  return { login: useBrowser(t, chrome), chrome };
}

// 安装版 CdpBrowser.close：关闭回调抛错被库吞掉，仍照常 resolve；进程此时还在。
function swallowingChrome(t, child) {
  const connection = Object.assign(new EventEmitter(), { dispose: () => {} });
  const chrome = new CdpBrowser(connection, [], undefined, child, async () => {
    throw new Error('cdp_connection_closed');
  });
  chrome.pages = async () => [{ goto: reset }];
  return useBrowser(t, chrome);
}

async function untilFailed(login, flowId) {
  for (let i = 0; i < 200 && login.getFlow(flowId).status !== 'failed'; i += 1) await delay(5);
  assert.equal(login.getFlow(flowId).status, 'failed');
  await delay(10); // 失败收口发起的关窗落定
}

const reset = async () => { throw new Error('net::ERR_CONNECTION_RESET'); };

test('1105 浏览器已起而导航失败：登录域仍握有它，退出完成时已关闭', async (t) => {
  const { login, chrome } = launchedChrome(t, { goto: reset });
  const { flowId } = login.startLogin('P');
  await untilFailed(login, flowId);
  assert.equal(login.getFlow(flowId).reason, 'browser_launch_failed');
  await login.shutdown();
  assert.equal(chrome.closed, 1);
});

test('1105 浏览器已起而取页失败且首次关窗失败：退出时再次关闭', async (t) => {
  const { login, chrome } = launchedChrome(t, { pages: reset, closeFailures: 1 });
  const { flowId } = login.startLogin('P');
  await untilFailed(login, flowId);
  await login.shutdown();
  assert.equal(chrome.closed, 2);
});

test('1105 导航在途时停用并退出，导航随后失败仍关闭浏览器后才完成', async (t) => {
  let fail;
  let navigating;
  const arrived = new Promise((resolve) => { navigating = resolve; });
  const { login, chrome } = launchedChrome(t, {
    goto: () => new Promise((_, reject) => {
      fail = reject;
      navigating();
    }),
  });
  login.startLogin('P');
  await arrived;
  login.cancelFlow('P');
  let done = false;
  const closing = login.shutdown().then(() => { done = true; });
  await delay(0);
  assert.equal(done, false);
  fail(new Error('net::ERR_CONNECTION_RESET'));
  await closing;
  assert.equal(chrome.closed, 1);
});

test('1105 库吞掉关闭失败时，自有浏览器进程结束之前不算关闭完成', async (t) => {
  const child = ownedProcess();
  const login = swallowingChrome(t, child);
  const { flowId } = login.startLogin('P');
  await untilFailed(login, flowId);
  let done = false;
  const closing = login.shutdown().then(() => { done = true; });
  await delay(20);
  assert.equal(done, false, '进程还在就报了关闭完成');
  assert.equal(child.kills, 1);
  child.end();
  await closing;
});

test('1105 自有浏览器进程结束不了时退出失败，再次退出重新结束它', async (t) => {
  const child = ownedProcess({ refusals: 2 });
  const login = swallowingChrome(t, child);
  const { flowId } = login.startLogin('P');
  await untilFailed(login, flowId); // 失败收口的首次关闭即被拒
  await assert.rejects(login.shutdown(), { code: 'EPERM' });
  let done = false;
  const retry = login.shutdown().then(() => { done = true; });
  await delay(20);
  assert.equal(done, false);
  assert.equal(child.kills, 3);
  child.end();
  await retry;
});
