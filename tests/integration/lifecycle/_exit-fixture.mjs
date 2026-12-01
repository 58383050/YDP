// 退出链（seq 1105）被测环境装配：登录域、组合根、回环 HTTP 与真实导入域。
// 只供本目录两份 1105 用例使用；每个构造函数的清理都挂在调用它的用例上。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createBackup } from '../../../src/server/backup/create.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createHandler } from '../../../src/server/http.js';
import { createRoutes } from '../../../src/server/http/routes.js';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createImportWiring } from '../../../src/server/wiring/import-domain.js';
import { listenFree } from '../_listen.js';

export function loginEnv(t, browserLauncher) {
  const db = openDatabase(':memory:');
  migrate(db);
  const login = createAccountLogin({
    db,
    repo: createAccountRepository(db),
    credentialKey: 'test-only-key',
    publish: () => {},
    dataDir: os.tmpdir(),
    pollMs: 60000,
    browserLauncher,
  });
  t.after(() => {
    login.cancelFlow('P');
    db.close();
  });
  return login;
}

export function browser() {
  const handle = {
    closed: 0,
    cookies: async () => '',
    pageUrl: async () => '',
    close: async () => { handle.closed += 1; },
  };
  return handle;
}

// 与退出链无关的领域服务：装配期只被各路由工厂持有，用一个吞掉任意访问的替身顶位。
const unused = new Proxy(() => {}, {
  get: (_, key) => {
    if (key === 'then') return undefined;
    if (key === Symbol.iterator) return () => [][Symbol.iterator]();
    if (key === Symbol.toPrimitive) return () => '';
    return unused;
  },
  apply: () => unused,
});

export function memoryDb(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  return db;
}

// 真实组合根 createRoutes ＋ 真实登录域；只有浏览器与无关领域是替身。
export function compose(t, platformLogin, { stopDaily = () => {}, importShutdown = () => {}, importDomain, db = memoryDb(t) }, hooks) {
  const services = Object.fromEntries([
    'repo', 'library', 'health', 'societies', 'logJournal', 'logQuery', 'logDiagnostics',
    'crawlQueue', 'portObserver', 'crawlRepo', 'crawlVersions', 'clock', 'review', 'ai',
    'platformRepo', 'platformClient', 'dpyComputation', 'dpyRepository', 'waterfallDomain',
    'similarityDrive', 'miscSearch', 'download',
  ].map((name) => [name, unused]));
  return createRoutes({
    ...services,
    db,
    stream: { close: () => {}, publish: () => {} },
    platformLogin,
    backupDomain: { routes: [], daily: { stop: stopDaily } },
    importDomain: importDomain ?? { routes: [], registerWorker: () => {}, shutdown: importShutdown },
  }, hooks);
}

// 组合根装到回环 HTTP 上；process.exit 只记录退出码。
export async function serve(t, login, options) {
  const exit = { code: null };
  t.mock.method(process, 'exit', (code) => { exit.code = code; });
  let handler;
  let server;
  const routes = compose(t, login, options, {
    getServer: () => server,
    getInflight: () => handler.inflight(),
  });
  handler = createHandler({ routes, staticRoot: null });
  server = http.createServer(handler);
  const base = `http://127.0.0.1:${await listenFree(server)}`;
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const call = async (route, body, method = 'POST') => {
    const res = await fetch(base + route, {
      method,
      headers: { 'content-type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    return [res.status, await res.json()];
  };
  return { call, exit, server };
}

// 真实导入域（队列、定时唤醒、备份与合并），备份来自同一临时库。
export function realImport(t, { isBusy = () => false, onImported = () => {} } = {}) {
  const db = memoryDb(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'exit-1105-import-'));
  const importDomain = createImportWiring({
    db, dataDir: dir, pathConfig: { status: () => ({ backupDir: dir }) },
    clock: Date.now, isBusy, resume: () => {}, onImported,
  });
  const { file } = createBackup({ db, backupDir: dir, kind: 'manual' });
  t.after(() => {
    importDomain.shutdown();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { db, importDomain, file };
}

export async function until(check) {
  for (let i = 0; i < 400; i += 1) {
    if (await check()) return;
    await delay(10);
  }
  assert.fail('等待的状态未出现');
}

export async function queueImport(call, file) {
  const [status, { requestId }] = await call('/api/import/prepare', { file });
  assert.equal(status, 200);
  assert.equal((await call('/api/import/confirm', { requestId }))[0], 200);
}
