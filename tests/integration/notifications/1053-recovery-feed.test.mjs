import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startNotificationServer, getNotifications } from './_blackbox.js';

test('1053 a healthy backup-panel restore emits no A09 and corrupt mode exposes A09 without a database', async (t) => {
  const srv = await startNotificationServer(t);
  const codes = async () => (await getNotifications(srv)).cards.map((card) => card.code);
  assert.equal((await codes()).includes('A09'), false);

  const backupRes = await srv.request('POST', '/api/backup/run', {});
  assert.equal(backupRes.status, 200);
  const backupFile = backupRes.body.file ?? backupRes.body.name;
  assert.ok(backupFile, '应产出备份文件');

  const restoreRes = await srv.request('POST', '/api/backup/restore', { file: backupFile, name: backupFile });
  assert.equal(restoreRes.status, 200);
  assert.equal((await codes()).includes('A09'), false);

  // 先重启完成这次健康备份面板恢复（消耗 pending-restore.json），恢复完成后仍不发出 A09。
  await srv.restart();
  assert.equal((await srv.request('GET', '/api/health')).body.status, 'ok');
  assert.equal((await codes()).includes('A09'), false);

  // 停机清理 WAL/SHM 并破坏主库文件后重启真实服务进程：自动进入无库恢复模式并暴露 A09。
  await srv.stop();
  fs.rmSync(`${srv.dbFile}-wal`, { force: true });
  fs.rmSync(`${srv.dbFile}-shm`, { force: true });
  fs.writeFileSync(srv.dbFile, Buffer.from('corrupt-database-header-not-sqlite'));
  await srv.restart({ waitForHealth: false });

  const health = await srv.request('GET', '/api/health');
  assert.equal(health.body.status, 'db_corrupt');
  const feed = await srv.request('GET', '/api/notifications');
  assert.deepEqual(feed.body.cards.map(({ code }) => code), ['A09']);
});
