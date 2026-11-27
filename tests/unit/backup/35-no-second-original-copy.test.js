// B07 M1 seq 35 (G-CAND-40): 不新增原图第二份本地副本备份；图库目录加文件不影响备份字节，备份目录无原图。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { createBackupRoutes } from '../../../src/server/backup/routes.js';

test('35 原图文件不进入备份且图库增减未入库原图不改变备份内容，无 backup-originals 入口', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-35-'));
  const libDir = path.join(dir, '1an');
  const backupDir = path.join(dir, '1an_backup');
  fs.mkdirSync(path.join(libDir, 'artistA'), { recursive: true });
  fs.mkdirSync(backupDir, { recursive: true });
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const first = createBackup({ db, backupDir, kind: 'manual', now: () => 1_700_000_001_000 });
  for (let i = 0; i < 10; i += 1) {
    fs.writeFileSync(path.join(libDir, 'artistA', `img_${i}.png`), Buffer.from([0x89, 0x50, 0x4e, 0x47, i]));
  }
  const second = createBackup({ db, backupDir, kind: 'manual', now: () => 1_700_000_002_000 });

  assert.equal(second.meta.dataHash, first.meta.dataHash, '未写管理库的新增磁盘原图不改变备份数据 hash');
  for (const name of fs.readdirSync(backupDir)) {
    assert.equal(/\.(jpg|jpeg|png|webp|avif|gif)$/i.test(name), false, `备份目录不得含图片文件：${name}`);
  }

  const routes = createBackupRoutes({
    db,
    dataDir: dir,
    pathConfig: { status: () => ({ backupDir }) },
    clock: () => 1_700_000_003_000,
  });
  assert.equal(
    routes.some((r) => /original|image-copy|second-copy/i.test(r.path)),
    false,
    '不得存在原图第二副本备份路由',
  );
});
