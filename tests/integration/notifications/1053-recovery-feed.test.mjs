import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBackup } from '../../../src/server/backup/create.js';
import { requestRestore } from '../../../src/server/backup/restore.js';
import { notificationEnv } from './_fixture.js';
import { createRecoveryRoutes } from '../../../src/server/recovery/routes.js';

test('1053 a healthy backup-panel restore emits no A09 and corrupt mode exposes A09 without a database', async (t) => {
  const env = notificationEnv(t);
  const { db, get } = await env.boot();
  const codes = async () => (await get('/api/notifications')).cards.map((card) => card.code);
  assert.equal((await codes()).includes('A09'), false);
  const { file } = createBackup({ db, backupDir: env.dir });
  assert.equal(db.prepare('PRAGMA quick_check').get().quick_check, 'ok');
  requestRestore({ file, dataDir: env.dir, source: 'backup_panel', now: () => 42 });
  assert.equal(db.prepare('PRAGMA quick_check').get().quick_check, 'ok');
  assert.equal((await codes()).includes('A09'), false);

  const routes = createRecoveryRoutes({ config: { dataDir: env.dir }, backupDir: env.dir });
  const health = routes.find(({ path }) => path === '/api/health');
  assert.equal(health.handler().status, 'db_corrupt');
  const feed = routes.find(({ path }) => path === '/api/notifications');
  assert.deepEqual(feed.handler().cards.map(({ code }) => code), ['A09']);
});
