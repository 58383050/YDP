// SQLite 数据库迁移与核心表结构契约测试（进程级黑盒，零 src/server/*.js 内部导入）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, startServer } from '../../helpers/server-contract.mjs';

const MIGRATIONS_DIR = path.join(REPO_ROOT, 'src', 'server', 'db', 'migrations');

function expectedVersion() {
  if (!fs.existsSync(MIGRATIONS_DIR)) return null;
  const versions = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^\d{3}_[a-z_]+\.sql$/.test(f))
    .map((f) => Number(f.slice(0, 3)));
  return versions.length ? Math.max(...versions) : null;
}

function schema(db) {
  return db.prepare(`
    SELECT type, name, sql FROM sqlite_schema
    WHERE name NOT GLOB 'sqlite_*' ORDER BY type, name
  `).all();
}

test('m0-db-migrate-applies-all-is-repeatable-and-enforces-unique-constraints', async (t) => {
  const srv = await startServer(t);
  const want = expectedVersion();

  const initial = srv.openDb();
  const version = initial.prepare('PRAGMA user_version').get().user_version;
  assert.ok(version > 0);
  if (want !== null) assert.equal(version, want);
  const before = schema(initial);
  const artistId = initial.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid;
  const insert = 'INSERT INTO account (artist_id, platform, account_uid) VALUES (?, ?, ?)';
  initial.prepare(insert).run(artistId, 'pixiv', 'u1');

  await srv.restart();
  const db = srv.openDb();
  assert.equal(db.prepare('PRAGMA user_version').get().user_version, version);
  assert.deepEqual(schema(db), before);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
  assert.equal(db.prepare('SELECT artist_id FROM account WHERE platform=? AND account_uid=?')
    .get('pixiv', 'u1').artist_id, artistId);
  assert.throws(() => db.prepare(insert).run(artistId, 'pixiv', 'u1'), /UNIQUE constraint failed/);
  assert.throws(() => db.prepare('INSERT INTO library_config (id) VALUES (?)').run(2), /CHECK constraint failed/);
});
