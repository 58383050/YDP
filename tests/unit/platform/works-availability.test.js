// M2 单元：作品失效状态机（seq 603/607/608；方案卷一 §2.1 状态载体、§2.2(b) 页敏感消费）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createAvailability } from '../../../src/server/platform/works/availability.js';

function freshDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-avail-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

function seedWork(db, { sources }) {
  const admission = createAdmission(db);
  let workId = null;
  const wsIds = {};
  for (const s of sources) {
    const r = admission.admitSourceRecord(s, { now: 1 });
    workId = r.workId;
    wsIds[s.source] = r.workSourceId;
  }
  return { workId, wsIds };
}

test('608 (1) 唯一置失效入口：来源确认删除置 unavailable_confirmed；其余输入被确认门拒绝', (t) => {
  const db = freshDb(t);
  const { wsIds } = seedWork(db, { sources: [{ source: 'Y', sourcePid: '1', contentKey: 'a' }] });
  const availability = createAvailability(db);
  availability.confirmSourceDeletion(wsIds.Y, { outcome: 'source_confirmed_deleted', now: 2 });
  assert.equal(availability.getSource(wsIds.Y).status, 'unavailable_confirmed');
  // 扫描缺项/临时故障/全部不可达不得置位（608 (1)）
  const { wsIds: ids2 } = seedWork(db, { sources: [{ source: 'D', sourcePid: '2', contentKey: 'b' }] });
  for (const outcome of ['scan_missing', 'http_403', 'http_429', 'timeout', 'requires_login']) {
    assert.throws(() => availability.confirmSourceDeletion(ids2.D, { outcome, now: 2 }), /not_a_confirmed_deletion/, outcome);
  }
  assert.equal(availability.getSource(ids2.D).status, 'available', '非确认输入零置位');
});

test('598/608 临时故障路径：markTemporaryFailure 只收临时观测；恢复回 available（无粘滞）', (t) => {
  const db = freshDb(t);
  const { wsIds } = seedWork(db, { sources: [{ source: 'P', sourcePid: '7', pages: [{}, {}] }] });
  const availability = createAvailability(db);
  assert.throws(() => availability.markTemporaryFailure(wsIds.P, { outcome: 'source_confirmed_deleted', now: 2 }), /not_a_temporary_outcome/);
  availability.markTemporaryFailure(wsIds.P, { outcome: 'http_429', now: 2 });
  assert.equal(availability.getSource(wsIds.P).status, 'failed_temporary');
  availability.markRecovered(wsIds.P, { now: 3 });
  assert.equal(availability.getSource(wsIds.P).status, 'available', '598 (5) 恢复后回切、无低优先粘滞');
});

test('603 (1) 全部来源确认永久失效 → isWorkFullyUnavailable=true；但 work 行保留、无作品级失效标记', (t) => {
  const db = freshDb(t);
  const { workId, wsIds } = seedWork(db, {
    sources: [
      { source: 'Y', sourcePid: '1', contentKey: 'a' },
      { source: 'D', sourcePid: '2', contentKey: 'a' },
    ],
  });
  const availability = createAvailability(db);
  availability.confirmSourceDeletion(wsIds.Y, { outcome: 'source_confirmed_deleted', now: 2 });
  assert.equal(availability.isWorkFullyUnavailable(workId), false, '还有 D 未确认');
  availability.confirmSourceDeletion(wsIds.D, { outcome: 'source_confirmed_deleted', now: 3 });
  assert.equal(availability.isWorkFullyUnavailable(workId), true);
  // 作品行不删、无作品级失效字段（603 (1)：作品状态不转为失效——失效只在来源侧）
  assert.ok(db.prepare('SELECT id FROM work WHERE id = ?').get(workId));
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work_version WHERE work_id = ?').get(workId).n, 2, '版本行保留');
});

test('608 (2)(3) 失效是状态不是删除：置失效前后版本行与元数据行数不变、本域无删除路径', (t) => {
  const db = freshDb(t);
  const { workId, wsIds } = seedWork(db, { sources: [{ source: 'Y', sourcePid: '1', contentKey: 'a' }] });
  db.prepare('INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, ?, ?)').run(
    workId, '["tag1"]', 'Y', 1,
  );
  const availability = createAvailability(db);
  availability.confirmSourceDeletion(wsIds.Y, { outcome: 'source_confirmed_deleted', now: 2 });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work_meta').get().n, 1, '元数据保留');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work_version').get().n, 1, '版本行保留');
});
