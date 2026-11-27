// B07 M1 seq 70 (G-CAND-76): 不增加针对单份备份的个人辨识备注；仅凭日期、文件信息、单份校验与双份比对辨认。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { listBackups } from '../../../src/server/backup/list.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('70 备份 _backup_meta、listBackups 项与前端 UI 均无个人备注字段与输入', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-70-'));
  const db = openDatabase(':memory:');
  migrate(db);
  let bkp = null;
  t.after(() => {
    try { bkp?.close(); } catch { /* ignore */ }
    try { db.close(); } catch { /* ignore */ }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  const res = createBackup({ db, backupDir: dir, kind: 'manual', now: () => 1_700_000_000_000 });
  bkp = new DatabaseSync(res.file, { readOnly: true });

  const keys = bkp.prepare('SELECT key FROM _backup_meta').all().map((r) => r.key);
  assert.deepEqual(keys.sort(), ['created_at', 'data_hash', 'format_version', 'kind', 'schema_version']);

  const listed = listBackups({ backupDir: dir });
  assert.equal(listed.items.length, 1);
  const itemKeys = Object.keys(listed.items[0]);
  for (const k of itemKeys) {
    assert.equal(/note|remark|memo|comment|label|tag/i.test(k), false, `列表项不得含备注字段：${k}`);
  }

  for (const uiFile of [
    'src/web/settings/BackupPanel.vue',
    'src/web/settings/CheckPanel.vue',
    'src/web/settings/DiffPanel.vue',
  ]) {
    const text = fs.readFileSync(path.join(ROOT, uiFile), 'utf8');
    assert.equal(/备份备注|添加备注|personalNote|backupNote/i.test(text), false, `${uiFile} 不得含备份备注输入`);
  }
});
