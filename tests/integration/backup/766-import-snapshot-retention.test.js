// B07 M1 seq 766 (GM-154): 导入前安全快照保留最近 5 份，与日常备份保留策略分开。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';
import { seedManagedData, writeBackupMeta } from './_backup-fixture.js';

async function waitImportDone(ctx) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    const res = await ctx.request('GET', '/api/import/status');
    if (res.body.state === 'done' || res.body.state === 'failed') return res.body;
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
  throw new Error('import timeout');
}

test('766 连续 7 次 import 快照仅保留最新 5 份，且不与 daily 保留策略混合', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-bkp-766-' });
  const backupDir = (await srv.request('GET', '/api/library/status')).body.status.backupDir;
  const db = srv.openDb();
  seedManagedData(db);
  db.close();

  const baseRes = await srv.request('POST', '/api/backup/run');
  assert.equal(baseRes.status, 200, baseRes.text);
  const srcFile = path.join(srv.dir, 'source.sqlite');
  fs.copyFileSync(baseRes.body.file, srcFile);

  // 准备 6 份独立 daily 备份
  for (let i = 0; i < 6; i += 1) {
    const name = `2026010${i + 1}-000000-000-daily.sqlite`;
    const target = path.join(backupDir, name);
    fs.copyFileSync(srcFile, target);
    writeBackupMeta(target, { kind: 'daily', createdAt: 1_700_000_100_000 + i * 1000 });
  }

  // 连续触发 7 次真实 HTTP 导入，每次自动生成 1 份 import 安全快照并按策略清理
  for (let i = 0; i < 7; i += 1) {
    const prep = await srv.request('POST', '/api/import/prepare', { file: srcFile });
    assert.equal(prep.status, 200, prep.text);
    const conf = await srv.request('POST', '/api/import/confirm', { requestId: prep.body.requestId });
    assert.equal(conf.status, 200, conf.text);
    const st = await waitImportDone(srv);
    assert.equal(st.state, 'done', JSON.stringify(st));
    await new Promise((resolve) => setTimeout(resolve, 10));
  }

  const listRes = await srv.request('GET', '/api/backup/list');
  assert.equal(listRes.status, 200);
  const keptImports = listRes.body.items.filter((i) => i.kind === 'import');
  const keptDailies = listRes.body.items.filter((i) => i.kind === 'daily');

  assert.equal(keptImports.length, 5, 'import 快照独立保留最新 5 份');
  assert.ok(keptDailies.length >= 6, 'daily 保留策略互不混用');
});
