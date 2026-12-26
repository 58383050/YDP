// B07 M1 seq 29 (G-CAND-34): 不新增单独的管理数据备份密码/口令加密功能，且备份排除凭据表。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-29-' });

test('29 包目录经 library status 公开暴露，备份列表不含密码/口令字段', async () => {
  const srv = getServer();
  const db = srv.openDb();
  try {
    db.prepare('UPDATE library_config SET package_root = ?').run('packages');
  } finally {
    db.close();
  }
  const status = await srv.request('GET', '/api/library/status');
  assert.equal(status.status, 200);
  assert.equal(status.body.status.packageRoot, 'packages');

  const list = await srv.request('GET', '/api/backup/list');
  assert.equal(list.status, 200);
  assert.equal(/password|passphrase|encrypt|cipher/i.test(JSON.stringify(list.body)), false);
});

test('29 备份生成文件与 UI 均无密码/口令加密字段，平台和端口凭据均排除', async (t) => {
  const srv = getServer();
  const db = srv.openDb();
  try {
    db.prepare(
      "INSERT INTO platform_account (platform, account_uid, platform_username, status, created_at) VALUES ('P', 'u1', 'user1', 'active', 1000)",
    ).run();
    db.prepare(
      "INSERT INTO platform_credential (account_id, cipher, iv, updated_at) VALUES (1, 'secret-cipher', 'iv-1', 1000)",
    ).run();
    db.prepare(
      "INSERT INTO port_account (port, account_uid, username, cipher, iv) VALUES (7911, 'u1', 'user1', 'port-cipher', 'iv-2')",
    ).run();
  } finally {
    db.close();
  }

  // 即使请求体传入密码/加密参数，后端仍生成无加密标准 SQLite 备份并排除凭据表。
  const run = await srv.request('POST', '/api/backup/run', {
    password: 'secret-password',
    passphrase: 'secret-passphrase',
    encrypt: true,
  });
  assert.equal(run.status, 200);
  assert.ok(fs.existsSync(run.body.file));

  const bkp = new DatabaseSync(run.body.file, { readOnly: true });
  try {
    for (const table of ['platform_credential', 'port_account']) {
      assert.equal(bkp.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n, 0, `${table} 不得进入备份`);
    }

    const metaKeys = bkp.prepare('SELECT key FROM _backup_meta').all().map((r) => r.key);
    for (const k of metaKeys) {
      assert.equal(/password|passphrase|encrypt|cipher/i.test(k), false, `_backup_meta 不得含加密键：${k}`);
    }
  } finally {
    bkp.close();
  }

  for (const uiFile of [
    'src/web/settings/BackupPanel.vue',
    'src/web/settings/CheckPanel.vue',
    'src/web/settings/DiffPanel.vue',
    'src/web/settings/DataManagementPage.vue',
    'src/web/recovery/RecoveryGate.vue',
  ]) {
    const text = fs.readFileSync(path.join(REPO_ROOT, uiFile), 'utf8');
    assert.equal(/password|passphrase|encrypt|口令|密码加密/i.test(text), false, `${uiFile} 不得含备份口令/加密控件`);
  }
});
