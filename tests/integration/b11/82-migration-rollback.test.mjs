import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

test('B11-seq82 无版本检查/自动升级，保留迁移前快照与回滚', async (t) => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const allDeps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  assert.deepEqual(Object.keys(allDeps).filter((name) => /updater|auto-update|update-check/i.test(name)), []);

  // 健康启动验证不存在版本检查/升级路由。
  const healthy = await startServer(t, { prefix: 'r275-b11-seq82-ok-' });
  for (const routePath of ['/api/update', '/api/upgrade', '/api/version-check', '/api/release', '/api/release/latest']) {
    const res = await healthy.request('GET', routePath);
    assert.equal(res.status, 404, `不得注册版本检查/升级路由：${routePath}`);
  }
  await healthy.cleanup();

  // 制造真实迁移中途失败（002/003 成功提交后，004_library.sql 因同名 library_config 表冲突报错），
  // 验证真实服务进程在失败前生成 migration 快照并将主库完整回滚至迁移前状态。
  let beforeSchema = null;
  const failing = await startServer(t, {
    prefix: 'r275-b11-seq82-fail-',
    waitForReady: false,
    prepare: ({ dbFile }) => {
      const db = new DatabaseSync(dbFile);
      db.exec(`
        CREATE TABLE canary (value TEXT);
        INSERT INTO canary VALUES ('before');
        CREATE TABLE library_config (id INTEGER PRIMARY KEY);
        PRAGMA user_version = 1;
      `);
      db.close();
      const conn = new DatabaseSync(dbFile, { readOnly: true });
      beforeSchema = conn.prepare('SELECT type, name, sql FROM sqlite_schema ORDER BY type, name').all();
      conn.close();
    },
  });

  const { code } = await failing.exited;
  assert.notEqual(code, 0, '迁移冲突时服务进程必须非零退出');

  const backupDir = path.join(path.dirname(failing.libraryRoot), `${path.basename(failing.libraryRoot)}_backup`);
  assert.equal(fs.existsSync(backupDir), true, '迁移失败前必须建立备份目录');
  const snapshots = fs.readdirSync(backupDir).filter((name) => name.includes('migration') && name.endsWith('.sqlite'));
  assert.equal(snapshots.length, 1, '迁移失败前必须生成真实 migration 快照');

  const restored = new DatabaseSync(failing.dbFile, { readOnly: true });
  try {
    assert.deepEqual(
      restored.prepare('SELECT type, name, sql FROM sqlite_schema ORDER BY type, name').all(),
      beforeSchema,
      '整体回滚后主库结构必须逐项回到迁移前（无 002/003 半成品或 _backup_meta 残留）',
    );
    assert.equal(restored.prepare('SELECT value FROM canary').get().value, 'before', '回滚后业务数据保留');
    assert.equal(restored.prepare('PRAGMA user_version').get().user_version, 1, '回滚后 schema 版本回到迁移前');
    assert.equal(restored.prepare("SELECT name FROM sqlite_schema WHERE name = 'work_attribution'").get(), undefined, '部分迁移产物不得残留');
  } finally {
    restored.close();
  }
});
