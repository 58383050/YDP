// B07 M1 seq 62 (G-CAND-67): 不新增单画师完整管理资料的独立可恢复导出及导入；保留完整管理数据备份。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { startServer } from '../../helpers/server-contract.mjs';

test('62 备份路由无按画师导出入口，传 artistId 仍生成完整管理库备份', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-62-' });
  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (source_names, status) VALUES ('{\"Y\":\"A\"}', 'confirmed')").run();
    db.prepare("INSERT INTO artist (source_names, status) VALUES ('{\"Y\":\"B\"}', 'confirmed')").run();
  } finally {
    db.close();
  }

  for (const [method, urlPath] of [
    ['GET', '/api/backup/artist/1'],
    ['POST', '/api/backup/artist/1'],
    ['POST', '/api/backup/export-artist'],
    ['GET', '/api/backup/artists/1/export'],
  ]) {
    const res = await srv.request(method, urlPath, method === 'POST' ? {} : undefined);
    assert.ok(res.status === 404 || res.status === 405, `备份路由不得按画师拆分：${method} ${urlPath}`);
  }

  const run = await srv.request('POST', '/api/backup/run', { artistId: 1 });
  assert.equal(run.status, 200);
  assert.ok(fs.existsSync(run.body.file), '完整备份仍正常生成');

  const bkp = new DatabaseSync(run.body.file, { readOnly: true });
  try {
    assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM artist').get().n, 2, '不得按单画师过滤备份内容');
  } finally {
    bkp.close();
  }
});
