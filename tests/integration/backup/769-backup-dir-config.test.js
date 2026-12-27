// B07 M1 seq 769 (GM-158): 默认管理数据备份目录位于 1an 图库同级，可设置自定义位置；迁移后自定义目录不丢。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';
import { deriveBackupDir } from './_backup-fixture.js';

test('769 默认备份目录在图库同级；支持设置自定义目录与重置，且图库迁移后保留自定义目录', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-bkp-769-' });
  const expectedDefault = deriveBackupDir(srv.libraryRoot);
  assert.equal(expectedDefault, path.join(path.dirname(srv.libraryRoot), `${path.basename(srv.libraryRoot)}_backup`));

  const initial = await srv.request('GET', '/api/library/status');
  assert.equal(initial.status, 200);
  assert.equal(initial.body.status.backupDir, expectedDefault);
  assert.equal(initial.body.status.backupDirSource, 'default');

  const customDir = path.join(srv.dir, 'custom-backups');
  fs.mkdirSync(customDir);

  // 设置自定义备份目录
  const setRes = await srv.request('POST', '/api/library/backup-dir', { dir: customDir });
  assert.equal(setRes.status, 200, setRes.text);
  assert.equal(setRes.body.status.backupDir, customDir);
  assert.equal(setRes.body.status.backupDirSource, 'custom');

  // 迁移图库根目录后，自定义备份目录必须保留
  const newLib = path.join(srv.dir, 'moved-1an');
  fs.mkdirSync(newLib);
  const rootRes = await srv.request('POST', '/api/library/root', { root: newLib });
  assert.equal(rootRes.status, 200, rootRes.text);
  assert.equal(rootRes.body.status.root, newLib);
  assert.equal(rootRes.body.status.backupDir, customDir, '图库迁移后必须保留自定义备份目录');
  assert.equal(rootRes.body.status.backupDirSource, 'custom');

  // 重置回默认同级目录（随当前新图库根派生）
  const resetRes = await srv.request('POST', '/api/library/backup-dir/reset');
  assert.equal(resetRes.status, 200, resetRes.text);
  assert.equal(resetRes.body.status.backupDir, deriveBackupDir(newLib));
  assert.equal(resetRes.body.status.backupDirSource, 'default');

  // 不存在或非目录的路径拒绝 400
  const badRes = await srv.request('POST', '/api/library/backup-dir', {
    dir: path.join(srv.dir, 'missing-dir'),
  });
  assert.equal(badRes.status, 400);
});
