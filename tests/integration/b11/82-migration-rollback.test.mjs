import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';
import { bootstrapDatabase } from '../../../src/server/db-bootstrap.js';
import { listBackups } from '../../../src/server/backup/list.js';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq82 无版本检查/自动升级，保留迁移前快照与回滚', async (t) => {
  const pkg = JSON.parse(scan.read('package.json'));
  const allDeps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  assert.deepEqual(Object.keys(allDeps).filter((name) => /updater|auto-update|update-check/i.test(name)), []);
  assert.deepEqual(
    scan.routePaths().filter((route) => /(update|upgrade|version-check|release)/i.test(route.path)),
    [],
    '不得注册版本检查/升级路由',
  );

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b11-seq82-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  const dataDir = path.join(dir, 'data');
  const libraryRoot = path.join(dir, 'library');
  const dbFile = path.join(dataDir, 'r275.db');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(libraryRoot, { recursive: true });
  const db = new DatabaseSync(dbFile);
  db.exec("CREATE TABLE canary (value TEXT); INSERT INTO canary VALUES ('before'); PRAGMA user_version = 1;");
  db.close();
  const beforeSchema = (() => {
    const conn = new DatabaseSync(dbFile, { readOnly: true });
    const rows = conn.prepare('SELECT type, name, sql FROM sqlite_schema ORDER BY type, name').all();
    conn.close();
    return rows;
  })();
  await assert.rejects(
    () => bootstrapDatabase({
      config: { dataDir, dbFile, libraryRoot },
      now: () => 1_700_000_000_000,
      runMigrate: (conn) => {
        conn.exec('CREATE TABLE partial_upgrade (x INT);');
        throw new Error('b11_seq82_injected_failure');
      },
    }),
    /b11_seq82_injected_failure/,
  );
  const backupDir = path.join(path.dirname(libraryRoot), `${path.basename(libraryRoot)}_backup`);
  const snapshots = listBackups({ backupDir }).items.filter((item) => item.kind === 'migration');
  assert.equal(snapshots.length, 1, '迁移失败前必须生成真实 migration 快照');
  const restored = new DatabaseSync(dbFile, { readOnly: true });
  try {
    assert.deepEqual(
      restored.prepare('SELECT type, name, sql FROM sqlite_schema ORDER BY type, name').all(),
      beforeSchema,
      '整体回滚后主库结构必须逐项回到迁移前',
    );
    assert.equal(restored.prepare('SELECT value FROM canary').get().value, 'before', '回滚后业务数据保留');
    assert.equal(restored.prepare("SELECT name FROM sqlite_schema WHERE name = 'partial_upgrade'").get(), undefined, '部分迁移产物不得残留');
  } finally {
    restored.close();
  }
});
