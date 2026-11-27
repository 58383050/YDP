// B07 M1 seq 68 (G-CAND-74): 不新增两份备份只读差异比较结果的独立文件导出；只保留软件内 JSON 查看。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { createBackupRoutes } from '../../../src/server/backup/routes.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('68 diff 只返回 JSON 摘要，无 diff 文件导出端点与 UI 导出按钮，不新增任何文件', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-68-'));
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const left = createBackup({ db, backupDir: dir, kind: 'manual', now: () => 1_700_000_000_000 });
  db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run();
  const right = createBackup({ db, backupDir: dir, kind: 'manual', now: () => 1_700_000_005_000 });
  const filesBefore = fs.readdirSync(dir).sort();

  const routes = createBackupRoutes({
    db,
    dataDir: dir,
    pathConfig: { status: () => ({ backupDir: dir }) },
    clock: () => 1_700_000_010_000,
  });
  assert.equal(
    routes.some((r) => /diff.*(export|file|download)/i.test(r.path)),
    false,
    '不得存在 diff 文件导出端点',
  );

  const diffRoute = routes.find((r) => r.method === 'POST' && r.path === '/api/backup/diff');
  const out = diffRoute.handler({ body: { left: left.file, right: right.file } });
  assert.equal(out.compatible, true);
  assert.deepEqual(fs.readdirSync(dir).sort(), filesBefore, '比较后备份目录文件清单不变');

  const diffVue = fs.readFileSync(path.join(ROOT, 'src/web/settings/DiffPanel.vue'), 'utf8');
  assert.equal(/Blob|createObjectURL|download=|导出差异|导出比较/i.test(diffVue), false, 'DiffPanel 不得提供导出文件按钮');
});
