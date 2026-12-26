import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preferenceLabel, refreshAppliedPreferences } from '../../../src/web/shell/preference-refresh.js';
import { WATERFALL_PREF_KEYS } from '../../../src/server/platform/ui-pref-catalog.js';

const EFFECTS = ['theme', 'hotkeys', 'columns', 'displayPrefs', 'hdCache', 'importSelection', 'blacklist', 'strict', 'resolutionFilter', 'sourcePriorities'];

async function calledFor(applied) {
  const called = [];
  await refreshAppliedPreferences(applied, Object.fromEntries(EFFECTS.map((name) => [name, () => called.push(name)])));
  return called.sort();
}

test('84 每个已应用项只刷新它自己的消费面', async () => {
  const cases = {
    waterfall_theme: 'theme',
    waterfall_hotkeys: 'hotkeys',
    waterfall_columns: 'columns',
    waterfall_masonry_layout: 'displayPrefs',
    waterfall_justified_base_width: 'displayPrefs',
    waterfall_thumb_sample: 'displayPrefs',
    waterfall_show_reso: 'displayPrefs',
    waterfall_resolution_filter: 'resolutionFilter',
    waterfall_full_img_preload: 'displayPrefs',
    waterfall_preload_num: 'displayPrefs',
    hd_preview_cache_max_bytes: 'hdCache',
    import_select_only_new_artist: 'importSelection',
    waterfall_blacklist: 'blacklist',
    waterfall_strict: 'strict',
    sourcePriorities: 'sourcePriorities',
  };
  for (const [item, effect] of Object.entries(cases)) {
    assert.deepEqual(await calledFor([item]), [effect], item);
  }
});

test('84 服务端可迁移的每一项都有界面名称与消费面，未知键原样显示', async () => {
  const localOnly = ['waterfall_anchor', 'managed_backup_keep_daily'];
  const portable = [...WATERFALL_PREF_KEYS.filter((key) => !localOnly.includes(key)), 'sourcePriorities'];
  for (const item of portable) {
    assert.notEqual(preferenceLabel(item), item, item);
    assert.equal((await calledFor([item])).length, 1, item);
  }
  assert.equal(preferenceLabel('mystery_option'), 'mystery_option');
});

test('84 同一消费面合并刷新一次，无应用项不刷新', async () => {
  assert.deepEqual(await calledFor(['waterfall_show_reso', 'waterfall_preload_num']), ['displayPrefs']);
  assert.deepEqual(await calledFor(['waterfall_show_reso', 'waterfall_resolution_filter']), ['displayPrefs', 'resolutionFilter']);
  assert.deepEqual(await calledFor([]), []);
});
