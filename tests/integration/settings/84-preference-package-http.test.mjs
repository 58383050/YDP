// seq 84 的设置路由面：经真实服务进程 HTTP 端点与 SQLite 快照。领域判法见 84-preference-package。
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { DEFAULT_BINDINGS } from '../../../src/web/shell/hotkeys.js';
import {
  clearPrefs, restorePriorities, seedArtist, seedSource,
  snapshotPrefsAndOrders, startApp,
} from './_app-process.mjs';

const BASE = '/api/settings/preference-package';
const REORDERED = {
  image: ['X', 'Y', 'P', 'D', 'G', 'R34'],
  name: ['Y', 'X', 'D', 'P', 'G', 'R34'],
  tag: ['Y', 'D', 'G', 'R34', 'X', 'P'],
};
// 每个可迁移键一个取值；覆盖全部 15 个可迁移键。
const SAMPLES = {
  waterfall_theme: 'dark',
  waterfall_strict: 'strict',
  waterfall_columns: 6,
  waterfall_blacklist: ['tag_a', 'tag_b'],
  waterfall_hotkeys: { ...DEFAULT_BINDINGS, 'pageInput.submit': 'Space' },
  hd_preview_cache_max_bytes: 2 * 1024 * 1024,
  import_select_only_new_artist: true,
  waterfall_masonry_layout: 'justified',
  waterfall_justified_base_width: 500,
  waterfall_thumb_sample: true,
  waterfall_show_reso: true,
  waterfall_full_img_preload: false,
  waterfall_preload_num: 3,
  misc_search_root: 'D:/misc',
  waterfall_resolution_filter: {
    enabled: true,
    root: { kind: 'cmp', axis: 'width', op: 'gte', value: 1024 },
  },
};
// 浏览位置属历史；备份保留份数直接决定清理哪些本机备份。
const NOT_PORTABLE = ['waterfall_anchor', 'managed_backup_keep_daily'];
const PORTABLE = Object.keys(SAMPLES).sort();

let sourceApp;
let targetApp;
let initialOrders;
const getSource = () => sourceApp;
const getTarget = () => targetApp;

before(async () => {
  [sourceApp, targetApp] = await Promise.all([
    startApp(null, { prefix: 'r275-84-http-src-' }),
    startApp(null, { prefix: 'r275-84-http-dst-' }),
  ]);
  seedSource(sourceApp.db, 'X', { state: 'active' });
  seedSource(targetApp.db, 'X', { state: 'active' });
  initialOrders = snapshotPrefsAndOrders(sourceApp.db).orders;
});

after(async () => {
  await Promise.all([sourceApp?.cleanup(), targetApp?.cleanup()]);
});

beforeEach(() => {
  for (const app of [getSource(), getTarget()]) {
    clearPrefs(app.db);
    restorePriorities(app.db, initialOrders);
  }
});

const prefOf = (db, key) => db.prepare('SELECT value FROM ui_pref WHERE key = ?').get(key)?.value ?? null;
async function save(app, key, value) {
  const res = await app.request('PUT', `/api/ui-prefs/${key}`, { value });
  assert.equal(res.status, 200, key);
}

test('84 HTTP 导出覆盖全部可迁移偏好键，值经预览与应用后逐字到达新环境', async () => {
  const source = getSource();
  const target = getTarget();
  for (const [key, value] of Object.entries(SAMPLES)) await save(source, key, value);
  await save(source, 'waterfall_anchor', '123456');
  await save(source, 'managed_backup_keep_daily', 3);

  const exported = await source.request('GET', BASE);
  assert.equal(exported.status, 200);
  assert.deepEqual(Object.keys(exported.body.preferences).sort(), PORTABLE);
  assert.deepEqual(exported.body.preferences, {
    ...SAMPLES,
    waterfall_resolution_filter: JSON.stringify(SAMPLES.waterfall_resolution_filter),
  });

  const preview = await target.request('POST', `${BASE}/preview`, exported.body);
  assert.equal(preview.status, 200);
  assert.deepEqual(preview.body, { conflicts: [], unsupported: [] });

  const applied = await target.request('POST', `${BASE}/apply`, { package: exported.body });
  assert.equal(applied.status, 200);
  assert.deepEqual([...applied.body.applied].sort(), PORTABLE);
  for (const key of PORTABLE) assert.equal(prefOf(target.db, key), prefOf(source.db, key), key);
  for (const key of NOT_PORTABLE) assert.equal(prefOf(target.db, key), null, key);
});

test('84 HTTP 只导出用户设置过的项，未设置项不以缺省值冒充', async () => {
  const source = getSource();
  await save(source, 'waterfall_show_reso', true);
  const { body } = await source.request('GET', BASE);
  assert.deepEqual(body.preferences, { waterfall_show_reso: true });
});

test('84 HTTP 冲突逐项反馈，只覆盖明确选择的项', async () => {
  const source = getSource();
  const target = getTarget();
  await save(source, 'waterfall_columns', 6);
  await save(source, 'waterfall_theme', 'dark');
  assert.equal((await source.request('PUT', '/api/settings/source-priorities', REORDERED)).status, 200);
  await save(target, 'waterfall_columns', 4);

  const pack = (await source.request('GET', BASE)).body;
  const beforeSnap = snapshotPrefsAndOrders(target.db);

  const preview = await target.request('POST', `${BASE}/preview`, pack);
  assert.deepEqual(preview.body, { conflicts: ['waterfall_columns', 'sourcePriorities'], unsupported: [] });
  assert.deepEqual(snapshotPrefsAndOrders(target.db), beforeSnap);

  const kept = await target.request('POST', `${BASE}/apply`, { package: pack });
  assert.deepEqual(kept.body, {
    applied: ['waterfall_theme'],
    conflicts: ['waterfall_columns', 'sourcePriorities'],
    unsupported: [],
  });
  assert.equal(prefOf(target.db, 'waterfall_columns'), '4');

  const chosen = await target.request('POST', `${BASE}/apply`, {
    package: pack,
    overwrite: ['waterfall_columns', 'sourcePriorities'],
  });
  assert.deepEqual(chosen.body, {
    applied: ['waterfall_columns', 'sourcePriorities'],
    conflicts: [],
    unsupported: [],
  });
  assert.equal(prefOf(target.db, 'waterfall_columns'), '6');
  assert.deepEqual((await target.request('GET', '/api/settings/source-priorities')).body.image, REORDERED.image);
});

test('84 HTTP 两端来源集合不同时来源排序列为不支持，其余偏好照常应用', async (t) => {
  const source = getSource();
  const bareTarget = await startApp(t, { prefix: 'r275-84-bare-' });
  assert.equal((await source.request('PUT', '/api/settings/source-priorities', REORDERED)).status, 200);
  await save(source, 'waterfall_columns', 6);
  const pack = (await source.request('GET', BASE)).body;
  const orders = snapshotPrefsAndOrders(bareTarget.db).orders;

  const preview = await bareTarget.request('POST', `${BASE}/preview`, pack);
  assert.deepEqual(preview.body, { conflicts: [], unsupported: ['sourcePriorities'] });
  const applied = await bareTarget.request('POST', `${BASE}/apply`, {
    package: pack,
    overwrite: ['sourcePriorities'],
  });
  assert.deepEqual(applied.body, {
    applied: ['waterfall_columns'],
    conflicts: [],
    unsupported: ['sourcePriorities'],
  });
  assert.deepEqual(snapshotPrefsAndOrders(bareTarget.db).orders, orders);
});

test('84 HTTP 不兼容的包、非法值、非法排序与非法选择清单返回 400 且零写入', async () => {
  const source = getSource();
  const target = getTarget();
  await save(source, 'waterfall_theme', 'dark');
  await save(source, 'waterfall_preload_num', 3);
  const pack = (await source.request('GET', BASE)).body;
  const beforeSnap = snapshotPrefsAndOrders(target.db);

  const rejected = [
    {},
    { ...pack, format: 'other-format' },
    { ...pack, formatVersion: pack.formatVersion + 1 },
    { ...pack, preferences: 'waterfall_theme' },
    { ...pack, preferences: { ...pack.preferences, waterfall_preload_num: 99 } },
    { ...pack, sourcePriorities: null },
    { ...pack, sourcePriorities: { ...pack.sourcePriorities, tag: ['P', 'Y', 'D', 'G', 'R34', 'X'] } },
  ];
  for (const bad of rejected) {
    assert.equal((await target.request('POST', `${BASE}/preview`, bad)).status, 400, JSON.stringify(bad));
    assert.equal((await target.request('POST', `${BASE}/apply`, { package: bad })).status, 400, JSON.stringify(bad));
    assert.deepEqual(snapshotPrefsAndOrders(target.db), beforeSnap);
  }
  const badChoice = await target.request('POST', `${BASE}/apply`, { package: pack, overwrite: 'waterfall_theme' });
  assert.equal(badChoice.status, 400);
  for (const urlPath of [`${BASE}/preview`, `${BASE}/apply`]) {
    assert.equal((await target.request('POST', urlPath)).status, 400, urlPath);
  }
  assert.deepEqual(snapshotPrefsAndOrders(target.db), beforeSnap);
});

test('84 HTTP 应用中途写入失败时整次回滚', async () => {
  const source = getSource();
  const target = getTarget();
  await save(source, 'waterfall_theme', 'dark');
  await save(source, 'waterfall_preload_num', 3);
  const pack = (await source.request('GET', BASE)).body;
  const beforeSnap = snapshotPrefsAndOrders(target.db);
  // 主题先写成功，预加载张数写入时失败。
  target.db.exec(`CREATE TRIGGER reject_preload BEFORE INSERT ON ui_pref
    WHEN NEW.key = 'waterfall_preload_num' BEGIN SELECT RAISE(ABORT, 'preload write failed'); END`);
  try {
    const failed = await target.request('POST', `${BASE}/apply`, { package: pack });
    assert.equal(failed.status, 500);
  } finally {
    target.db.exec('DROP TRIGGER IF EXISTS reject_preload');
  }
  assert.deepEqual(snapshotPrefsAndOrders(target.db), beforeSnap);
});

test('84 组合根接线：运行中的应用可导出与应用偏好包，导入来源排序走既有名称重算', async () => {
  const target = getTarget();
  const artistId = seedArtist(target.db, {
    currentName: 'D-name',
    sourceNames: { d: 'D-name', x: 'X-name' },
  });
  const nameOf = async () => (await target.request('GET', '/api/artist-panel')).body.artists
    .find((row) => row.artistId === artistId).name;
  assert.equal(await nameOf(), 'D-name');

  const exported = await target.request('GET', BASE);
  assert.equal(exported.status, 200);
  assert.deepEqual(exported.body.preferences, {});
  const pack = {
    ...exported.body,
    preferences: { waterfall_columns: 6 },
    sourcePriorities: { ...exported.body.sourcePriorities, name: ['X', 'Y', 'D', 'P', 'G', 'R34'] },
  };
  const applied = await target.request('POST', `${BASE}/apply`, {
    package: pack,
    overwrite: ['sourcePriorities'],
  });
  assert.equal(applied.status, 200);
  assert.deepEqual(applied.body.applied, ['waterfall_columns', 'sourcePriorities']);
  assert.equal((await target.request('GET', '/api/ui-prefs/waterfall_columns')).body.value, '6');
  assert.equal(await nameOf(), 'X-name');
});
