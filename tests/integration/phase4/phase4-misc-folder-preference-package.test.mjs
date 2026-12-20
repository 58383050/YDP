// 第4阶段（用户 2026-12-19 裁决 5）：杂图文件夹路径与既有偏好包同源迁移。
// 规则原文：设置页增加可配置的杂图文件夹路径，默认 D:\1uid备份\新建文件夹；
// 改后即时生效并持久化，随既有偏好设置包迁移，不新造第二套设置存储。
// 本文件用真 SQLite 验证导入/导出语义，不触网、不碰生产路径。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';
import { createPreferencePackage } from '../../../src/server/settings/preference-package.js';

const DEFAULT_ROOT = 'D:\\1uid备份\\新建文件夹';
const CUSTOM_ROOT = 'D:\\杂图测试';

// 既有来源排序读面只需满足偏好包的两个调用；本用例不验证排序。
const priority = {
  orderFor: () => ['Y', 'D', 'P'],
  prepareReorder: (orders) => ({ orders, commit() {} }),
};

function env(t) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  t.after(() => db.close());
  const prefs = createUiPrefs(db);
  const pack = createPreferencePackage({ db, prefs, priority });
  return { db, prefs, pack };
}

test('第4阶段 偏好包：用户设置过的杂图路径随包导出，未设置不带出默认值', (t) => {
  const { prefs, pack } = env(t);
  const empty = pack.exportPreferences();
  assert.equal('misc_search_root' in empty.preferences, false, '缺省值不是用户偏好，不带出');

  prefs.set('misc_search_root', CUSTOM_ROOT);
  const exported = pack.exportPreferences();
  assert.equal(exported.preferences.misc_search_root, CUSTOM_ROOT, '已设置值必须随包迁移');
});

test('第4阶段 偏好包：导入杂图路径写入同一 ui_pref，来源本机值被明确覆盖才改', (t) => {
  const { prefs, pack } = env(t);
  prefs.set('misc_search_root', CUSTOM_ROOT);
  const incoming = {
    format: 'grill-me-preferences',
    formatVersion: 1,
    preferences: { misc_search_root: DEFAULT_ROOT },
    sourcePriorities: { image: ['Y', 'D', 'P'], name: ['Y', 'D', 'P'], tag: ['Y', 'D', 'P'] },
  };
  assert.deepEqual(pack.previewImport(incoming).conflicts, ['misc_search_root'], '与来源本机值不同须标冲突');
  const skipped = pack.applyImport(incoming);
  assert.deepEqual(skipped.applied, [], '未选择覆盖时不改本机值');
  assert.equal(prefs.get('misc_search_root'), CUSTOM_ROOT);

  const applied = pack.applyImport(incoming, { overwrite: ['misc_search_root'] });
  assert.deepEqual(applied.applied, ['misc_search_root']);
  assert.equal(prefs.get('misc_search_root'), DEFAULT_ROOT, '明确覆盖后写入同一存储');
});

test('第4阶段 偏好包：非法杂图路径整包拒绝，不落一半', (t) => {
  const { prefs, pack } = env(t);
  const incoming = {
    format: 'grill-me-preferences',
    formatVersion: 1,
    preferences: { misc_search_root: '   ' },
    sourcePriorities: { image: ['Y', 'D', 'P'], name: ['Y', 'D', 'P'], tag: ['Y', 'D', 'P'] },
  };
  assert.throws(() => pack.applyImport(incoming, { overwrite: ['misc_search_root'] }), { status: 400 });
  assert.equal(prefs.get('misc_search_root'), null, '非法值不得落库');
});