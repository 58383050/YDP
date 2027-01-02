import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';
import { startServer } from '../../helpers/server-contract.mjs';

async function exit(srv) {
  assert.deepEqual((await srv.request('POST', '/api/exit')).body, { ok: true });
  assert.equal((await srv.exited).code, 0);
}

test('desktop trusts a drained shutdown once and checks again after forced termination', async t => {
  const srv = await startServer(t, { args: ['--desktop'] });
  await exit(srv);
  await srv.restart();
  assert.match(srv.stdout, /database: clean restart/);
  await srv.restart();
  assert.match(srv.stdout, /正在校验数据库/);
});

test('offline changes invalidate a clean shutdown and CHECK violations enter recovery', async t => {
  const srv = await startServer(t, { args: ['--desktop'] });
  await exit(srv);
  const db = new DatabaseSync(srv.dbFile);
  try {
    db.exec('CREATE TABLE damaged(x INTEGER CHECK(x>0)); PRAGMA ignore_check_constraints=ON; INSERT INTO damaged VALUES(-1)');
  } finally {
    db.close();
  }
  await srv.restart();
  for (let i = 0; i < 100; i++) {
    if ((await srv.request('GET', '/api/health')).body?.status === 'db_corrupt') return;
    await delay(100);
  }
  assert.fail('changed database was admitted despite a failed CHECK constraint');
});

test('runtime reclaims oversized WAL after the last pinned snapshot releases without further writes', async t => {
  const srv = await startServer(t);
  const writer = srv.openDb();
  const reader = srv.openDb({ readOnly: true });
  writer.exec('PRAGMA wal_autocheckpoint=0; CREATE TABLE payload(data BLOB)');
  reader.exec('BEGIN; SELECT count(*) FROM payload');
  writer.exec('INSERT INTO payload VALUES(zeroblob(73400320))');
  const size = () => fs.statSync(srv.dbFile + '-wal', { throwIfNoEntry: false })?.size ?? 0;
  const limit = 64 * 1024 * 1024;
  assert.ok(size() > limit);
  assert.equal(reader.prepare('SELECT count(*) AS n FROM payload').get().n, 0);
  reader.exec('ROLLBACK');
  for (let i = 0; size() > limit && i < 100; i++) await delay(100);
  assert.ok(size() <= limit);
  assert.equal(reader.prepare('SELECT length(data) AS bytes FROM payload').get().bytes, 73400320);
});
