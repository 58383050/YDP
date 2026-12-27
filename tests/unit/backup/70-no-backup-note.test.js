// B07 M1 seq 70 (G-CAND-76): 不增加针对单份备份的个人辨识备注；仅凭日期、文件信息、单份校验与双份比对辨认。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

test('70 备份 _backup_meta、listBackups 项与前端 UI 均无个人备注字段与输入', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-70-' });
  const run = await srv.request('POST', '/api/backup/run', {
    note: 'personal-note-value',
    remark: 'personal-remark-value',
    memo: 'personal-memo-value',
    label: 'personal-label-value',
  });
  assert.equal(run.status, 200);

  const bkp = new DatabaseSync(run.body.file, { readOnly: true });
  try {
    const keys = bkp.prepare('SELECT key FROM _backup_meta').all().map((r) => r.key);
    assert.deepEqual(keys.sort(), ['created_at', 'data_hash', 'format_version', 'kind', 'schema_version']);
  } finally {
    bkp.close();
  }

  const listed = await srv.request('GET', '/api/backup/list');
  assert.equal(listed.status, 200);
  const manualItem = listed.body.items.find((item) => item.file === run.body.file);
  assert.ok(manualItem, '手动备份应出现在列表中');
  for (const item of listed.body.items) {
    for (const k of Object.keys(item)) {
      assert.equal(/note|remark|memo|comment|label|tag/i.test(k), false, `列表项不得含备注字段：${k}`);
    }
  }
  assert.equal(JSON.stringify(listed.body).includes('personal-note-value'), false);

  for (const uiFile of [
    'src/web/settings/BackupPanel.vue',
    'src/web/settings/CheckPanel.vue',
    'src/web/settings/DiffPanel.vue',
  ]) {
    const text = fs.readFileSync(path.join(REPO_ROOT, uiFile), 'utf8');
    assert.equal(/备份备注|添加备注|personalNote|backupNote/i.test(text), false, `${uiFile} 不得含备份备注输入`);
  }
});
