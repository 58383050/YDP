import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import { createDailyBackup } from '../../../src/server/backup/daily.js';
import { listBackups } from '../../../src/server/backup/list.js';
import { createHandler } from '../../../src/server/http.js';
import { createLifecycleRoutes } from '../../../src/server/lifecycle/routes.js';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { listenFree } from '../_listen.js';

test('782 R2-N01 退出排空 503 后继续服务，并在空闲时生成日备', async (t) => {
  const { db, dataDir, backupDir } = await createBackupEnv(t);
  seedManagedData(db);
  let busy = true;
  const daily = createDailyBackup({
    db, dataDir, getBackupDir: () => backupDir, getDailyKeep: () => 7,
    isBusy: () => busy, checkIntervalMs: 30,
  });
  daily.start();
  t.after(() => daily.stop());
  const entered = Promise.withResolvers();
  const slow = Promise.withResolvers();
  const handle = createHandler({ staticRoot: null, routes: [
    ...createLifecycleRoutes({ stream: { close() {} }, onExit: daily.stop }, {
      getServer: () => server,
      getInflight: () => handle.inflight(),
    }),
    { method: 'GET', path: '/api/slow', handler: () => { entered.resolve(); return slow.promise; } },
    { method: 'GET', path: '/api/health', handler: () => ({ status: 'ok' }) },
  ] });
  const server = http.createServer(handle);
  t.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://127.0.0.1:${await listenFree(server)}`;
  const pending = fetch(`${base}/api/slow`);
  try {
    await entered.promise;
    const exit = await fetch(`${base}/api/exit`, { method: 'POST' });
    assert.equal(exit.status, 503);
    assert.equal((await exit.json()).error, 'requests_not_drained');
    assert.equal((await fetch(`${base}/api/health`)).status, 200);
  } finally {
    slow.resolve({ ok: true });
    await pending;
  }
  busy = false;
  const count = () => listBackups({ backupDir }).items.filter((item) => item.kind === 'daily').length;
  const deadline = Date.now() + 2000;
  while (!count() && Date.now() < deadline) await delay(25);
  assert.equal(count(), 1);
});
