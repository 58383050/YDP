// seq 84 的设置路由面：经真实 HTTP 处理器与真实组合根进程。领域判法见 84-preference-package。
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { createHandler } from '../../../src/server/http.js';
import { applyArtistNames } from '../../../src/server/identity/names.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createSettingsRoutes } from '../../../src/server/settings/routes.js';
import {
  MANAGED_BACKUP_KEEP_DAILY,
  WATERFALL_PREF_KEYS,
  validatePrefValue,
} from '../../../src/server/platform/ui-pref-catalog.js';
import { DEFAULT_BINDINGS } from '../../../src/web/shell/hotkeys.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { listenFree } from '../_listen.js';
import { startApp } from './_app-process.mjs';

const BASE = '/api/settings/preference-package';
const REORDERED = {
  image: ['X', 'Y', 'P', 'D'],
  name: ['Y', 'X', 'D', 'P'],
  tag: ['Y', 'D', 'X', 'P'],
};

// 每个可迁移键一个取值；键表新增键而此处与排除清单都没有交代时，往返用例会失败。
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
const NOT_PORTABLE = ['waterfall_anchor', MANAGED_BACKUP_KEEP_DAILY];

function environment(t) {
  const env = createWaterfallEnv(t);
  env.priority.registerNewSource('X');
  env.db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
  return env;
}

async function serve(t, env) {
  const server = createServer(createHandler({
    routes: createSettingsRoutes({ priority: env.priority, db: env.db, prefs: env.prefs }),
  }));
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return async (method, path, body) => {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };
}

function save(env, key, value) {
  env.prefs.set(key, validatePrefValue(key, value));
}

const snapshot = (env) => ({
  prefs: env.db.prepare('SELECT key, value FROM ui_pref ORDER BY key').all(),
  orders: env.db.prepare('SELECT * FROM source_priority ORDER BY dimension, position').all(),
});

test('84 HTTP 导出覆盖全部可迁移偏好键，值经预览与应用后逐字到达新环境', async (t) => {
  const source = environment(t);
  const target = environment(t);
  for (const [key, value] of Object.entries(SAMPLES)) save(source, key, value);
  save(source, 'waterfall_anchor', '123456');
  save(source, MANAGED_BACKUP_KEEP_DAILY, 3);
  const from = await serve(t, source);
  const to = await serve(t, target);

  const exported = await from('GET', BASE);
  assert.equal(exported.status, 200);
  const portable = WATERFALL_PREF_KEYS.filter((key) => !NOT_PORTABLE.includes(key)).sort();
  assert.deepEqual(Object.keys(exported.body.preferences).sort(), portable);
  assert.deepEqual(exported.body.preferences, {
    ...SAMPLES,
    waterfall_resolution_filter: JSON.stringify(SAMPLES.waterfall_resolution_filter),
  });

  assert.deepEqual(await to('POST', `${BASE}/preview`, exported.body), {
    status: 200,
    body: { conflicts: [], unsupported: [] },
  });
  const applied = await to('POST', `${BASE}/apply`, { package: exported.body });
  assert.equal(applied.status, 200);
  assert.deepEqual([...applied.body.applied].sort(), portable);
  for (const key of portable) assert.equal(target.prefs.get(key), source.prefs.get(key), key);
  for (const key of NOT_PORTABLE) assert.equal(target.prefs.get(key), null, key);
});

test('84 HTTP 只导出用户设置过的项，未设置项不以缺省值冒充', async (t) => {
  const env = environment(t);
  save(env, 'waterfall_show_reso', true);
  const request = await serve(t, env);
  const { body } = await request('GET', BASE);
  assert.deepEqual(body.preferences, { waterfall_show_reso: true });
});

test('84 HTTP 冲突逐项反馈，只覆盖明确选择的项', async (t) => {
  const source = environment(t);
  const target = environment(t);
  save(source, 'waterfall_columns', 6);
  save(source, 'waterfall_theme', 'dark');
  source.priority.reorderAll(REORDERED);
  save(target, 'waterfall_columns', 4);
  const from = await serve(t, source);
  const to = await serve(t, target);
  const pack = (await from('GET', BASE)).body;
  const before = snapshot(target);

  const preview = await to('POST', `${BASE}/preview`, pack);
  assert.deepEqual(preview.body, { conflicts: ['waterfall_columns', 'sourcePriorities'], unsupported: [] });
  assert.deepEqual(snapshot(target), before);

  const kept = await to('POST', `${BASE}/apply`, { package: pack });
  assert.deepEqual(kept.body, {
    applied: ['waterfall_theme'],
    conflicts: ['waterfall_columns', 'sourcePriorities'],
    unsupported: [],
  });
  assert.equal(target.prefs.get('waterfall_columns'), '4');

  const chosen = await to('POST', `${BASE}/apply`, {
    package: pack,
    overwrite: ['waterfall_columns', 'sourcePriorities'],
  });
  assert.deepEqual(chosen.body, {
    applied: ['waterfall_columns', 'sourcePriorities'],
    conflicts: [],
    unsupported: [],
  });
  assert.equal(target.prefs.get('waterfall_columns'), '6');
  assert.deepEqual(target.priority.orderFor('image'), REORDERED.image);
});

test('84 HTTP 两端来源集合不同时来源排序列为不支持，其余偏好照常应用', async (t) => {
  const source = environment(t);
  const target = createWaterfallEnv(t);
  source.priority.reorderAll(REORDERED);
  save(source, 'waterfall_columns', 6);
  const from = await serve(t, source);
  const to = await serve(t, target);
  const pack = (await from('GET', BASE)).body;
  const orders = snapshot(target).orders;

  const preview = await to('POST', `${BASE}/preview`, pack);
  assert.deepEqual(preview.body, { conflicts: [], unsupported: ['sourcePriorities'] });
  const applied = await to('POST', `${BASE}/apply`, { package: pack, overwrite: ['sourcePriorities'] });
  assert.deepEqual(applied.body, {
    applied: ['waterfall_columns'],
    conflicts: [],
    unsupported: ['sourcePriorities'],
  });
  assert.deepEqual(snapshot(target).orders, orders);
});

test('84 HTTP 不兼容的包、非法值、非法排序与非法选择清单返回 400 且零写入', async (t) => {
  const source = environment(t);
  const target = environment(t);
  save(source, 'waterfall_theme', 'dark');
  save(source, 'waterfall_preload_num', 3);
  const from = await serve(t, source);
  const to = await serve(t, target);
  const pack = (await from('GET', BASE)).body;
  const before = snapshot(target);

  const rejected = [
    {},
    { ...pack, format: 'other-format' },
    { ...pack, formatVersion: pack.formatVersion + 1 },
    { ...pack, preferences: 'waterfall_theme' },
    { ...pack, preferences: { ...pack.preferences, waterfall_preload_num: 99 } },
    { ...pack, sourcePriorities: null },
    { ...pack, sourcePriorities: { ...pack.sourcePriorities, tag: ['P', 'Y', 'D', 'X'] } },
  ];
  for (const bad of rejected) {
    assert.equal((await to('POST', `${BASE}/preview`, bad)).status, 400, JSON.stringify(bad));
    assert.equal((await to('POST', `${BASE}/apply`, { package: bad })).status, 400, JSON.stringify(bad));
    assert.deepEqual(snapshot(target), before);
  }
  const badChoice = await to('POST', `${BASE}/apply`, { package: pack, overwrite: 'waterfall_theme' });
  assert.equal(badChoice.status, 400);
  for (const path of [`${BASE}/preview`, `${BASE}/apply`]) {
    assert.equal((await to('POST', path)).status, 400, path);
  }
  assert.deepEqual(snapshot(target), before);
});

test('84 HTTP 应用中途写入失败时整次回滚', async (t) => {
  const source = environment(t);
  const target = environment(t);
  save(source, 'waterfall_theme', 'dark');
  save(source, 'waterfall_preload_num', 3);
  const from = await serve(t, source);
  const to = await serve(t, target);
  const pack = (await from('GET', BASE)).body;
  const before = snapshot(target);
  // 主题先写成功，预加载张数写入时失败。
  target.db.exec(`CREATE TRIGGER reject_preload BEFORE INSERT ON ui_pref
    WHEN NEW.key = 'waterfall_preload_num' BEGIN SELECT RAISE(ABORT, 'preload write failed'); END`);
  const failed = await to('POST', `${BASE}/apply`, { package: pack });
  assert.equal(failed.status, 500);
  assert.deepEqual(snapshot(target), before);
});

test('84 组合根接线：运行中的应用可导出与应用偏好包，导入来源排序走既有名称重算', async (t) => {
  const { db, request } = await startApp(t);
  const repo = createIdentityRepository(db);
  createPriorityResolver(db).registerNewSource('X');
  db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
  const artistId = repo.createArtist({ status: 'confirmed' });
  applyArtistNames(repo, artistId, { d: 'D-name' });
  repo.setSourceName(artistId, 'X', 'X-name');
  const nameOf = async () => (await request('GET', '/api/artist-panel')).body.artists
    .find((row) => row.artistId === artistId).name;
  assert.equal(await nameOf(), 'D-name');

  const exported = await request('GET', BASE);
  assert.equal(exported.status, 200);
  assert.deepEqual(exported.body.preferences, {});
  const pack = {
    ...exported.body,
    preferences: { waterfall_columns: 6 },
    sourcePriorities: { ...exported.body.sourcePriorities, name: ['X', 'Y', 'D', 'P', 'G', 'R34'] },
  };
  const applied = await request('POST', `${BASE}/apply`, { package: pack, overwrite: ['sourcePriorities'] });
  assert.equal(applied.status, 200);
  assert.deepEqual(applied.body.applied, ['waterfall_columns', 'sourcePriorities']);
  assert.equal((await request('GET', '/api/ui-prefs/waterfall_columns')).body.value, '6');
  assert.equal(await nameOf(), 'X-name');
});
