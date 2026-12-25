// seq 84（F04）：预览是只读操作；来源排序的合法性判定与保存共用同一处。
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seedSource, snapshotPrefsAndOrders, startApp } from './_app-process.mjs';

const PACKAGE = '/api/settings/preference-package';
const PRIORITIES = '/api/settings/source-priorities';

test('84 预览在数据库写拒绝触发器下仍可正常执行含来源排序的偏好包，非法排序照常拒绝', async (t) => {
  const { db, request } = await startApp(t, { prefix: 'r275-84-readonly-' });
  seedSource(db, 'X', { state: 'active' });
  const base = (await request('GET', PACKAGE)).body;
  const moved = { ...base, sourcePriorities: { ...base.sourcePriorities, name: ['X', 'Y', 'D', 'P', 'G', 'R34'] } };
  const illegal = { ...base, sourcePriorities: { ...base.sourcePriorities, tag: ['P', 'Y', 'D', 'G', 'R34', 'X'] } };
  const beforeSnap = snapshotPrefsAndOrders(db);

  // 通过 SQLite 触发器强制拦截任何对偏好与排序表的写入，证明预览纯只读。
  const guards = [
    "CREATE TRIGGER guard_pref_ins BEFORE INSERT ON ui_pref BEGIN SELECT RAISE(ABORT, 'readonly'); END",
    "CREATE TRIGGER guard_pref_upd BEFORE UPDATE ON ui_pref BEGIN SELECT RAISE(ABORT, 'readonly'); END",
    "CREATE TRIGGER guard_pref_del BEFORE DELETE ON ui_pref BEGIN SELECT RAISE(ABORT, 'readonly'); END",
    "CREATE TRIGGER guard_prio_ins BEFORE INSERT ON source_priority BEGIN SELECT RAISE(ABORT, 'readonly'); END",
    "CREATE TRIGGER guard_prio_upd BEFORE UPDATE ON source_priority BEGIN SELECT RAISE(ABORT, 'readonly'); END",
    "CREATE TRIGGER guard_prio_del BEFORE DELETE ON source_priority BEGIN SELECT RAISE(ABORT, 'readonly'); END",
  ];
  for (const sql of guards) db.exec(sql);
  try {
    const movedPreview = await request('POST', `${PACKAGE}/preview`, moved);
    assert.equal(movedPreview.status, 200);
    assert.deepEqual(movedPreview.body, { conflicts: ['sourcePriorities'], unsupported: [] });

    const basePreview = await request('POST', `${PACKAGE}/preview`, base);
    assert.equal(basePreview.status, 200);
    assert.deepEqual(basePreview.body, { conflicts: [], unsupported: [] });

    assert.equal((await request('POST', `${PACKAGE}/preview`, illegal)).status, 400);
  } finally {
    for (const name of [
      'guard_pref_ins', 'guard_pref_upd', 'guard_pref_del',
      'guard_prio_ins', 'guard_prio_upd', 'guard_prio_del',
    ]) {
      db.exec(`DROP TRIGGER IF EXISTS ${name}`);
    }
  }
  assert.deepEqual(snapshotPrefsAndOrders(db), beforeSnap);

  const applied = await request('POST', `${PACKAGE}/apply`, {
    package: moved,
    overwrite: ['sourcePriorities'],
  });
  assert.equal(applied.status, 200);
  assert.deepEqual(applied.body.applied, ['sourcePriorities']);
  assert.deepEqual((await request('GET', PRIORITIES)).body.name, ['X', 'Y', 'D', 'P', 'G', 'R34']);
});
