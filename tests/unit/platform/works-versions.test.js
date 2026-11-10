// M2 单元：作品—版本一对多模型（seq 601；方案卷一 §2.1）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

function freshDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-ver-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

test('601 (1) 版本记录含分辨率与来源关联字段，不强制同作品只留一条', (t) => {
  const db = freshDb(t);
  const versions = createVersions(db);
  const now = 1;
  const workId = db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid;
  versions.insertVersion({
    workId, source: 'Y', sourcePid: '1', resolution: '1000x1000', contentKey: 'a', sourceWorkId: '1', now,
  });
  versions.insertVersion({
    workId, source: 'Y', sourcePid: '1', resolution: '2000x2000', contentKey: 'b', sourceWorkId: '1', now,
  });
  const rows = versions.listByWork(workId);
  assert.equal(rows.length, 2, '两版并存');
  assert.deepEqual(rows.map((r) => r.resolution), ['1000x1000', '2000x2000']);
  assert.deepEqual(rows.map((r) => [r.source, r.source_pid, r.source_work_id]), [['Y', '1', '1'], ['Y', '1', '1']], '各自保留来源关联');
});

test('601 (2) 双版本并存：删除或更新一版不影响另一版', (t) => {
  const db = freshDb(t);
  const versions = createVersions(db);
  const workId = db.prepare('INSERT INTO work (created_at) VALUES (?)').run(1).lastInsertRowid;
  const id1 = versions.insertVersion({ workId, source: 'D', sourcePid: '5', contentKey: 'a', now: 1 });
  const id2 = versions.insertVersion({ workId, source: 'D', sourcePid: '5', contentKey: 'b', now: 1 });
  db.prepare('DELETE FROM work_version WHERE id = ?').run(id1);
  const remaining = versions.getVersion(id2);
  assert.ok(remaining, '另一版关联完整');
  assert.equal(remaining.content_key, 'b');
});
