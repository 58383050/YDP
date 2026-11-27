// B07 M1 seq 50 (G-CAND-55): 用户主动选择两份兼容管理数据备份的只读差异比较（不改主库、不自动合并/恢复、不比原图；兼容旧版且按站点 PID 比较归属）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv, seedManagedData, sha256File, startTestServer } from './_backup-fixture.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { diffBackups } from '../../../src/server/backup/diff.js';
import { createBackupRoutes } from '../../../src/server/backup/routes.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { BACKUP_META_TABLE } from '../../../src/server/backup/format.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

function makeV21Backup(file) {
  const migDir = path.join(ROOT, 'src/server/db/migrations');
  const files = fs
    .readdirSync(migDir)
    .filter((f) => /^\d{3}_[a-z_]+\.sql$/.test(f))
    .sort()
    .filter((f) => Number(f.slice(0, 3)) <= 21);
  const bkp = new DatabaseSync(file);
  try {
    for (const f of files) bkp.exec(fs.readFileSync(path.join(migDir, f), 'utf8'));
    bkp.exec('PRAGMA user_version = 21');
    bkp.exec(`CREATE TABLE ${BACKUP_META_TABLE} (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
    const st = bkp.prepare(`INSERT INTO ${BACKUP_META_TABLE} (key, value) VALUES (?, ?)`);
    st.run('format_version', '1');
    st.run('kind', 'manual');
    st.run('created_at', '1700000000000');
    st.run('schema_version', '21');
    st.run('data_hash', 'v21');
  } finally {
    bkp.close();
  }
}

test('50 双份只读差异比较：画师/来源关联/DPY/作品/文件增删改、按站点 PID 归属变更与兼容旧版比较，主库不变', async (t) => {
  const { backupDir, dbFile, db, dataDir } = createBackupEnv(t);
  const first = seedManagedData(db, { now: 1_700_000_000_000, suffix: 'a' });
  // F02：通过真实归属仓储按站点 PID（非 work.id）写入初始归属
  const attrRepo = createAttributionRepository(db);
  // 确保有一条纯数字站点 PID 作品用于精确核验 F02
  const wPid = Number(db.prepare('INSERT INTO work (created_at) VALUES (1700000000001)').run().lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, 'P', '12345', 'available')").run(wPid);
  const addSource = db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, ?, ?, 'available')");
  const addWork = db.prepare('INSERT INTO work (created_at) VALUES (1700000000001)');
  addSource.run(addWork.run().lastInsertRowid, 'D', '12345');
  addSource.run(addWork.run().lastInsertRowid, 'Y', '23456');
  attrRepo.upsertAttribution(12345, { yid: '23456', mainArtistId: first.artistId, pLinkState: 'linked' });

  const left = createBackup({ db, backupDir, kind: 'manual', now: () => 1_700_000_001_000 });

  // 修改管理数据：新增 1 位画师/作品/DPY/本地文件，推进第一位画师 DPY 标记，并更改 PID 12345 的主画师归属
  const second = seedManagedData(db, { now: 1_700_000_010_000, suffix: 'b' });
  db.prepare('UPDATE dpy_marker SET boundary_work_id = ? WHERE artist_id = ?').run(second.workId, first.artistId);
  attrRepo.upsertAttribution(12345, { mainArtistId: second.artistId, pLinkState: 'linked' });
  const right = createBackup({ db, backupDir, kind: 'manual', now: () => 1_700_000_020_000 });

  db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  const liveHashBefore = sha256File(dbFile);

  const diff = diffBackups({ left: left.file, right: right.file });
  assert.equal(diff.compatible, true);
  assert.equal(diff.summary.artists.added, 1);
  assert.equal(diff.summary.sourceLinks.added, 1);
  assert.equal(diff.summary.dpy.added, 1);
  assert.equal(diff.summary.dpy.changed, 1);
  assert.equal(diff.summary.works.added, 1);
  assert.deepEqual(
    diff.details.works.filter(({ change }) => change === 'changed').map(({ key }) => key).sort(),
    ['P:12345', 'Y:23456'],
    '主画师变化作用于 P 的 PID 与已关联的 YID，跨站同号 D 作品不受影响',
  );
  assert.equal(diff.summary.files.added, 1);
  assert.equal('originalBytes' in diff.summary, false, '不比较原图文件');
  assert.equal('libraryStats' in diff.summary, false, '不恢复独立图库统计');

  // F01：兼容旧版（v21 缺 content_key 列）与当前版比较不报 no such column 且原文件 sha256 不变
  const v21File = path.join(backupDir, 'v21-left.sqlite');
  makeV21Backup(v21File);
  const v21HashBefore = sha256File(v21File);
  const compatDiff = diffBackups({ left: v21File, right: right.file });
  assert.equal(compatDiff.compatible, true);
  assert.ok(compatDiff.summary.artists.added >= 2);
  assert.equal(sha256File(v21File), v21HashBefore, '兼容旧版比较不得修改原备份文件');

  const routes = createBackupRoutes({
    db,
    dataDir,
    pathConfig: { status: () => ({ backupDir }) },
    clock: () => 1_700_000_030_000,
  });
  const base = await startTestServer(t, routes);
  const res = await fetch(`${base}/api/backup/diff`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ left: path.basename(v21File), right: path.basename(right.file) }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.compatible, true);

  assert.equal(sha256File(dbFile), liveHashBefore, '双份只读比较绝不改写当前数据库');
});
