// B07 M1 seq 50 (G-CAND-55): 用户主动选择两份兼容管理数据备份的只读差异比较（不改主库、不自动合并/恢复、不比原图；兼容旧版且按站点 PID 比较归属）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';
import { waitForStartupRound } from '../../helpers/startup-round.mjs';
import { buildOldSchemaBackup, seedManagedData, sha256File } from './_backup-fixture.js';

test('50 双份只读差异比较：画师/来源关联/DPY/作品/文件增删改、按站点 PID 归属变更与兼容旧版比较，主库不变', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-bkp-50-', createLibraryRoot: false });
  // 登记启动轮后再写入抓取范围，避免把样本纳入后台抓取。
  await waitForStartupRound(t, srv);
  const backupDir = (await srv.request('GET', '/api/library/status')).body.status.backupDir;
  const db = srv.openDb();

  const first = seedManagedData(db, { now: 1_700_000_000_000, suffix: 'a' });
  const wPid = Number(db.prepare('INSERT INTO work (created_at) VALUES (1700000000001)').run().lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, 'P', '12345', 'available')").run(wPid);
  const addSource = db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, ?, ?, 'available')");
  const addWork = db.prepare('INSERT INTO work (created_at) VALUES (1700000000001)');
  addSource.run(addWork.run().lastInsertRowid, 'D', '12345');
  addSource.run(addWork.run().lastInsertRowid, 'Y', '23456');
  db.prepare(
    "INSERT INTO work_attribution (pid, yid, main_artist_id, archive_society_id, p_link_state) VALUES (12345, '23456', ?, NULL, 'linked')",
  ).run(first.artistId);

  const leftRes = await srv.request('POST', '/api/backup/run');
  assert.equal(leftRes.status, 200, leftRes.text);
  const left = leftRes.body;

  // 修改管理数据：新增 1 位画师/作品/DPY/本地文件，推进第一位画师 DPY 标记，并更改 PID 12345 的主画师归属
  await new Promise((resolve) => setTimeout(resolve, 10));
  const second = seedManagedData(db, { now: 1_700_000_010_000, suffix: 'b' });
  db.prepare('UPDATE dpy_marker SET boundary_work_id = ? WHERE artist_id = ?').run(second.workId, first.artistId);
  db.prepare('UPDATE work_attribution SET main_artist_id = ? WHERE pid = 12345').run(second.artistId);

  const rightRes = await srv.request('POST', '/api/backup/run');
  assert.equal(rightRes.status, 200, rightRes.text);
  const right = rightRes.body;

  assert.equal(db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get().busy, 0, '主库哈希基线必须完成 WAL 回写');
  db.close();
  const liveHashBefore = sha256File(srv.dbFile);

  const diffRes = await srv.request('POST', '/api/backup/diff', {
    left: path.basename(left.file),
    right: path.basename(right.file),
  });
  assert.equal(diffRes.status, 200, diffRes.text);
  const diff = diffRes.body;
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
  buildOldSchemaBackup(v21File, 21);
  const v21HashBefore = sha256File(v21File);

  const compatRes = await srv.request('POST', '/api/backup/diff', {
    left: 'v21-left.sqlite',
    right: path.basename(right.file),
  });
  assert.equal(compatRes.status, 200, compatRes.text);
  const compatDiff = compatRes.body;
  assert.equal(compatDiff.compatible, true);
  assert.ok(compatDiff.summary.artists.added >= 2);
  assert.equal(sha256File(v21File), v21HashBefore, '兼容旧版比较不得修改原备份文件');
  assert.equal(sha256File(srv.dbFile), liveHashBefore, '双份只读比较绝不改写当前数据库');
});
