// seq 1105：退出清理失败之后的重试与恢复。
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { listenFree } from '../_listen.js';
import { browser, loginEnv, memoryDb, queueImport, realImport, serve, until } from './_exit-fixture.mjs';

test('1105 导入进行中关窗失败：再次退出仍等该导入完成才报完成', async (t) => {
  let imported;
  let closes = 0;
  const handle = browser();
  handle.close = async () => {
    closes += 1;
    if (closes === 1) throw new Error('close_refused');
  };
  const login = loginEnv(t, async () => handle);
  const { db, importDomain, file } = realImport(t, {
    onImported: () => new Promise((resolve) => { imported = resolve; }),
  });
  const { call, exit, server } = await serve(t, login, { db, importDomain });

  await queueImport(call, file);
  await until(() => imported);
  assert.equal((await call('/api/platform/login', { platform: 'P' }))[0], 200);
  assert.equal((await call('/api/exit'))[0], 500);
  let reply = null;
  const retry = call('/api/exit').then((value) => { reply = value; });
  await until(() => closes === 2);
  await delay(50);
  assert.equal(reply, null, '导入未完成就报了完成');
  assert.equal(server.listening, true);
  imported();
  await retry;
  assert.deepEqual(reply, [200, { ok: true }]);
  await delay(20); // 响应的 finish 须在 process.exit 替身仍有效时落定
  assert.equal(exit.code, 0);
});

test('1105 一个窗口关闭失败后再次退出，仍等另一个在途关闭完成', async (t) => {
  let pCloses = 0;
  let dClosed;
  let dCloses = 0;
  const handles = { P: browser(), D: browser() };
  handles.P.close = async () => {
    pCloses += 1;
    if (pCloses === 1) throw new Error('close_refused');
  };
  handles.D.close = () => {
    dCloses += 1;
    return new Promise((resolve) => { dClosed = resolve; });
  };
  const login = loginEnv(t, async ({ platform }) => handles[platform]);
  login.startLogin('P');
  login.startLogin('D');
  await delay(0);
  await assert.rejects(login.shutdown(), { message: 'close_refused' });
  let done = false;
  const retry = login.shutdown().then(() => { done = true; });
  await delay(0);
  assert.equal(done, false);
  dClosed();
  await retry;
  assert.equal(pCloses, 2);
  assert.equal(dCloses, 1);
});

test('1105 退出失败恢复登录后，旧流程迟到的启动失败不顶掉新流程', async (t) => {
  const failing = browser();
  let dCloses = 0;
  failing.close = async () => {
    dCloses += 1;
    if (dCloses === 1) throw new Error('close_refused');
  };
  let rejectOld;
  let pLaunches = 0;
  const login = loginEnv(t, ({ platform }) => {
    if (platform === 'D') return Promise.resolve(failing);
    pLaunches += 1;
    if (pLaunches > 1) return Promise.resolve(browser());
    return new Promise((_, reject) => { rejectOld = reject; });
  });
  login.startLogin('D');
  login.startLogin('P');
  await delay(0);
  await assert.rejects(login.shutdown(), { message: 'close_refused' });
  const fresh = login.startLogin('P');
  rejectOld(new Error('late_launch_failure'));
  await delay(10);
  assert.equal(login.startLogin('P').flowId, fresh.flowId);
  assert.equal(pLaunches, 2);
});

test('1105 退出失败恢复登录后，旧流程迟到的校验通过仍不落盘', async (t) => {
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
  const handles = { P: browser(), D: browser() };
  handles.D.cookies = async () => 'session=1';
  let pCloses = 0;
  handles.P.close = async () => {
    pCloses += 1;
    if (pCloses === 1) throw new Error('close_refused');
  };
  const db = memoryDb(t);
  db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'D'").run(`http://127.0.0.1:${port}`);
  let saved = 0;
  const login = createAccountLogin({
    db,
    repo: { ...createAccountRepository(db), saveCredential: () => { saved += 1; } },
    credentialKey: 'test-only-key',
    publish: () => {},
    dataDir: os.tmpdir(),
    pollMs: 10,
    browserLauncher: async ({ platform }) => handles[platform],
  });
  t.after(() => login.cancelFlow('P'));
  login.startLogin('P');
  const { flowId } = login.startLogin('D');
  await arrived;
  await assert.rejects(login.shutdown(), { message: 'close_refused' });
  release();
  await delay(100);
  assert.equal(saved, 0);
  assert.equal(login.holdsSession('D', '7'), false);
  assert.equal(login.getFlow(flowId).reason, 'app_exit');
});
