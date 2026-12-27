import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-789-' });

test('789 backup HTTP routes do not expose cross-domain target resolution', async () => {
  const srv = getServer();
  for (const [method, urlPath] of [
    ['POST', '/api/backup/resolve-target'],
    ['GET', '/api/backup/target'],
    ['POST', '/api/backup/target'],
  ]) {
    const res = await srv.request(method, urlPath, method === 'POST' ? {} : undefined);
    assert.ok(res.status === 404 || res.status === 405, `不应暴露跨城目标解析路由 ${method} ${urlPath}`);
  }
});

test('789 fixed backup table set previews cleanly via /api/import/prepare except machine settings', async () => {
  const srv = getServer();
  const run = await srv.request('POST', '/api/backup/run', {});
  assert.equal(run.status, 200);
  const backupFile = run.body.file;
  assert.ok(fs.existsSync(backupFile));

  // 读取备份文件里的受管表清单（不含 library_config），确认每张受管表都能被 /api/import/prepare 正常处理而无未处理表报错。
  const bkp = new DatabaseSync(backupFile, { readOnly: true });
  let tables = [];
  try {
    tables = bkp
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> '_backup_meta'")
      .all()
      .map((r) => r.name);
  } finally {
    bkp.close();
  }
  assert.ok(tables.includes('library_config'), '备份文件应包含 library_config 表');

  const copyPath = path.join(srv.dir, 'import-preview.sqlite');
  fs.copyFileSync(backupFile, copyPath);
  const prepare = await srv.request('POST', '/api/import/prepare', { file: copyPath });
  assert.equal(prepare.status, 200, `prepare failed: ${prepare.text}`);
  assert.equal(prepare.text.includes('import_table_unhandled'), false);
  assert.equal(prepare.body.preview?.skipped?.library_config, 1, '本机设置 library_config 应被跳过导入');
  assert.deepEqual(prepare.body.preview?.conflicts ?? [], []);

  if (prepare.body.requestId) {
    await srv.request('POST', '/api/import/cancel', { requestId: prepare.body.requestId });
  }
});
