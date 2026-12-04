import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
// 静态导入也让真实库在启动器用例替换 fs.existsSync 之前装载完。
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { listenFree } from '../_listen.js';
import { loginEnv, memoryDb } from './_exit-fixture.mjs';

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
test('1105 exits while a system browser sign-in awaits manual import', async (t) => {
  const opened = [];
  const login = loginEnv(t, (url) => opened.push(url));
  const flow = await login.startLogin('P', 7911);
  assert.equal(flow.status, 'awaiting');
  assert.equal(opened.length, 1);
  await login.shutdown();
  assert.throws(() => login.cancelBrowserLogin(flow.flowId), { message: 'login_finished' });
  assert.throws(() => login.startLogin('P', 7911), { message: 'app_exiting', status: 503 });
  assert.equal(opened.length, 1);
});

test('1105 discards a verification that completes after account sign-in shutdown', async (t) => {
  const entered = Promise.withResolvers();
  const pending = Promise.withResolvers();
  const db = memoryDb(t);
  const login = createAccountLogin({
    db, repo: createAccountRepository(db), credentialKey: 'key', publish: () => {},
    openBrowser: () => {},
    request: () => { entered.resolve(); return pending.promise; },
  });
  const flow = await login.startLogin('D', 7907);
  const importing = login.importCookie('D', 'sid=fixture', 7907, 7907, flow.flowId);
  await entered.promise;
  await login.shutdown();
  pending.resolve({ status: 200, body: '{"id":"d1","name":"test"}' });
  assert.equal((await importing).reason, 'app_exit');
  assert.equal(login.readPortAccount(7907), null);
});
