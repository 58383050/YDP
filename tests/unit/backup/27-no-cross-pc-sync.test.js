// B07 M1 seq 27 (G-CAND-32): 不新增跨电脑自动同步管理数据；备份与恢复域零同步入口、零出网。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createBackupRoutes } from '../../../src/server/backup/routes.js';
import { createRecoveryRoutes } from '../../../src/server/recovery/routes.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

function readJsFiles(relDir) {
  const dir = path.join(ROOT, relDir);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((n) => n.endsWith('.js') || n.endsWith('.vue'))
    .map((n) => ({ name: `${relDir}/${n}`, text: fs.readFileSync(path.join(dir, n), 'utf8') }));
}

test('27 备份与恢复路由无 sync/remote/upload 同步入口，源码零出网调用', () => {
  const backupRoutes = createBackupRoutes({
    db: {},
    dataDir: '/tmp',
    pathConfig: { status: () => ({ backupDir: '/tmp' }) },
    clock: () => 0,
  });
  const recoveryRoutes = createRecoveryRoutes({ dataDir: '/tmp', backupDir: '/tmp' });
  const allRoutes = [...backupRoutes, ...recoveryRoutes];
  assert.ok(allRoutes.length >= 6);
  for (const r of allRoutes) {
    assert.equal(/sync|remote|upload|cloud/i.test(r.path), false, `禁止同步端点：${r.path}`);
  }

  const files = [
    ...readJsFiles('src/server/backup'),
    ...readJsFiles('src/server/recovery'),
    ...readJsFiles('src/web/settings'),
    ...readJsFiles('src/web/recovery'),
  ];
  assert.ok(files.length > 0, '非空扫描');
  for (const { name, text } of files) {
    assert.equal(
      /http-get|https?:\/\/(?!\$\{config\.host\})|http\.request|https\.request|WebSocket|XMLHttpRequest/i.test(text),
      false,
      `${name} 不得含出网调用`,
    );
    if (name.startsWith('src/server/')) {
      assert.equal(/\bfetch\s*\(/.test(text), false, `${name} 服务端备份/恢复域不得调用 fetch`);
    }
  }
});
