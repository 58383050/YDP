// seq 84（F04）：同一次应用内来源排序只校验一次；写入仍与其他偏好同进同退。
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPreferencePackage } from '../../../src/server/settings/preference-package.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';

const NAME = ['X', 'Y', 'D', 'P'];

function environment(t) {
  const env = createWaterfallEnv(t);
  env.priority.registerNewSource('X');
  env.db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
  const pack = createPreferencePackage({ db: env.db, prefs: env.prefs, priority: env.priority });
  const base = pack.exportPreferences();
  const incoming = {
    ...base,
    preferences: { waterfall_columns: 6 },
    sourcePriorities: { ...base.sourcePriorities, name: NAME },
  };
  // 每次完整校验恰好读一次活动来源，以此计校验次数。
  const prepare = env.db.prepare.bind(env.db);
  const seen = { checks: 0 };
  env.db.prepare = (sql) => {
    if (sql.includes("FROM source_adapter WHERE state = 'active'")) seen.checks += 1;
    return prepare(sql);
  };
  return { ...env, pack, incoming, seen };
}

test('84 应用与直接保存各只校验一次', (t) => {
  const env = environment(t);
  const applied = env.pack.applyImport(env.incoming, { overwrite: ['sourcePriorities'] });
  assert.deepEqual(applied.applied, ['waterfall_columns', 'sourcePriorities']);
  assert.equal(env.seen.checks, 1);
  assert.deepEqual(env.priority.orderFor('name'), NAME);

  env.seen.checks = 0;
  env.priority.reorderAll(env.incoming.sourcePriorities);
  assert.equal(env.seen.checks, 1);
});

test('84 排序写入失败时同批偏好一并回滚', (t) => {
  const env = environment(t);
  const before = env.priority.orderFor('name');
  env.db.exec(`CREATE TRIGGER reject_order BEFORE UPDATE ON source_priority
    WHEN NEW.dimension = 'name' BEGIN SELECT RAISE(ABORT, 'order write failed'); END`);
  assert.throws(() => env.pack.applyImport(env.incoming, { overwrite: ['sourcePriorities'] }));
  assert.equal(env.prefs.get('waterfall_columns'), null);
  assert.deepEqual(env.priority.orderFor('name'), before);
});
