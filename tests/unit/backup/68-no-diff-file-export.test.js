// B07 M1 seq 68 (G-CAND-74): 不新增两份备份只读差异比较结果的独立文件导出；只保留软件内 JSON 查看。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

test('68 diff 只返回 JSON 摘要，无 diff 文件导出端点与 UI 导出按钮，不新增任何文件', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-68-' });
  const left = await srv.request('POST', '/api/backup/run', {});
  assert.equal(left.status, 200);
  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run();
  } finally {
    db.close();
  }
  const right = await srv.request('POST', '/api/backup/run', {});
  assert.equal(right.status, 200);

  const backupDir = path.dirname(left.body.file);
  const filesBefore = fs.readdirSync(backupDir).sort();

  for (const [method, urlPath] of [
    ['POST', '/api/backup/diff/export'],
    ['GET', '/api/backup/diff/file'],
    ['POST', '/api/backup/diff/download'],
  ]) {
    const res = await srv.request(method, urlPath, method === 'POST' ? {} : undefined);
    assert.ok(res.status === 404 || res.status === 405, `不得存在 diff 文件导出端点：${method} ${urlPath}`);
  }

  const diff = await srv.request('POST', '/api/backup/diff', {
    left: left.body.file,
    right: right.body.file,
  });
  assert.equal(diff.status, 200);
  assert.equal(diff.body.compatible, true);
  assert.deepEqual(fs.readdirSync(backupDir).sort(), filesBefore, '比较后备份目录文件清单不变');

  const diffVue = fs.readFileSync(path.join(REPO_ROOT, 'src/web/settings/DiffPanel.vue'), 'utf8');
  assert.equal(/Blob|createObjectURL|download=|导出差异|导出比较/i.test(diffVue), false, 'DiffPanel 不得提供导出文件按钮');
});
