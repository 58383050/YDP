// B07 M1 seq 62 (G-CAND-67): 不新增单画师完整管理资料的独立可恢复导出及导入；保留完整管理数据备份。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createBackupRoutes } from '../../../src/server/backup/routes.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('62 备份路由与前端无按画师导出参数/入口，完整备份照常生成', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-62-'));
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const routes = createBackupRoutes({
    db,
    dataDir: dir,
    pathConfig: { status: () => ({ backupDir: dir }) },
    clock: () => 1_700_000_000_000,
  });
  for (const r of routes) {
    assert.equal(/artist/i.test(r.path), false, `备份路由不得按画师拆分：${r.path}`);
  }
  const createSrc = fs.readFileSync(path.join(ROOT, 'src/server/backup/create.js'), 'utf8');
  assert.equal(/artistId|artistScoped|artist_id/i.test(createSrc), false, 'create.js 不得按单画师过滤备份');

  const runRoute = routes.find((r) => r.method === 'POST' && r.path === '/api/backup/run');
  const out = runRoute.handler({ body: { artistId: 1 } });
  assert.ok(fs.existsSync(out.file), '完整备份仍正常生成');
});
