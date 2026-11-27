// B07 M1 seq 769 (GM-158): 默认管理数据备份目录位于 1an 图库同级，可设置自定义位置；迁移后自定义目录不丢。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { libraryFixture, startServer, call } from '../library/_fixture.js';
import { deriveBackupDir } from '../../../src/server/library/backup-dir.js';

test('769 默认备份目录在图库同级；支持设置自定义目录与重置，且图库迁移后保留自定义目录', async (t) => {
  const { dir, libraryRoot, services, routes } = libraryFixture(t);
  const expectedDefault = deriveBackupDir(libraryRoot);
  assert.equal(expectedDefault, path.join(path.dirname(libraryRoot), `${path.basename(libraryRoot)}_backup`));
  assert.equal(services.pathConfig.status().backupDir, expectedDefault);
  assert.equal(services.pathConfig.status().backupDirSource, 'default');

  const customDir = path.join(dir, 'custom-backups');
  fs.mkdirSync(customDir);
  const base = await startServer(t, routes);

  // 设置自定义备份目录
  const setRes = await call(base, '/api/library/backup-dir', {
    method: 'POST',
    body: { dir: customDir },
  });
  assert.equal(setRes.status, 200);
  assert.equal(setRes.body.status.backupDir, customDir);
  assert.equal(setRes.body.status.backupDirSource, 'custom');

  // 迁移图库根目录后，自定义备份目录必须保留
  const newLib = path.join(dir, 'moved-1an');
  fs.mkdirSync(newLib);
  services.pathConfig.stageRoot(newLib);
  const afterMigrate = services.pathConfig.commitRoot();
  assert.equal(afterMigrate.root, newLib);
  assert.equal(afterMigrate.backupDir, customDir, '图库迁移后必须保留自定义备份目录');
  assert.equal(afterMigrate.backupDirSource, 'custom');

  // 重置回默认同级目录（随当前新图库根派生）
  const resetRes = await call(base, '/api/library/backup-dir/reset', { method: 'POST' });
  assert.equal(resetRes.status, 200);
  assert.equal(resetRes.body.status.backupDir, deriveBackupDir(newLib));
  assert.equal(resetRes.body.status.backupDirSource, 'default');

  // 不存在或非目录的路径拒绝 400
  const badRes = await call(base, '/api/library/backup-dir', {
    method: 'POST',
    body: { dir: path.join(dir, 'missing-dir') },
  });
  assert.equal(badRes.status, 400);
});
