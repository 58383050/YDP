// seq 84（F04）：预览是只读操作；来源排序的合法性判定与保存共用同一处。
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPreferencePackage } from '../../../src/server/settings/preference-package.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';

test('84 只读连接上也能预览含来源排序的偏好包，非法排序照常拒绝', (t) => {
  const env = createWaterfallEnv(t);
  env.priority.registerNewSource('X');
  env.db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
  const pack = createPreferencePackage({ db: env.db, prefs: env.prefs, priority: env.priority });
  const base = pack.exportPreferences();
  const moved = { ...base, sourcePriorities: { ...base.sourcePriorities, name: ['X', 'Y', 'D', 'P'] } };
  const illegal = { ...base, sourcePriorities: { ...base.sourcePriorities, tag: ['P', 'Y', 'D', 'X'] } };
  const changes = () => env.db.prepare('SELECT total_changes() AS n').get().n;
  const before = changes();

  env.db.exec('PRAGMA query_only = ON');
  try {
    assert.deepEqual(pack.previewImport(moved), { conflicts: ['sourcePriorities'], unsupported: [] });
    assert.deepEqual(pack.previewImport(base), { conflicts: [], unsupported: [] });
    assert.throws(() => pack.previewImport(illegal), { status: 400 });
  } finally {
    env.db.exec('PRAGMA query_only = OFF');
  }
  assert.equal(changes(), before);

  assert.deepEqual(pack.applyImport(moved, { overwrite: ['sourcePriorities'] }).applied, ['sourcePriorities']);
  assert.deepEqual(env.priority.orderFor('name'), ['X', 'Y', 'D', 'P']);
});
