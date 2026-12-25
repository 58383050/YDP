// seq 84／1079（F02／F03）：普通保存只提交改过的动作与来源组，服务端并入当前值；
// 偏好包应用仍按用户选中的整项覆盖。请求次序即服务端处理次序，经真实路由。
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { createUiPrefRoutes as createTaskRoutes } from '../../../src/server/crawl/ui-pref-routes.js';
import { createHandler } from '../../../src/server/http.js';
import { createSettingsRoutes } from '../../../src/server/settings/routes.js';
import { DEFAULT_BINDINGS } from '../../../src/web/shell/hotkeys.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { listenFree } from '../_listen.js';

const HOTKEYS = '/api/ui-prefs/waterfall_hotkeys';
const PRIORITIES = '/api/settings/source-priorities';
const APPLY = '/api/settings/preference-package/apply';
const IMPORTED_TABLE = { ...DEFAULT_BINDINGS, 'preview.next': 'N' };
const IMPORTED_NAME = ['X', 'Y', 'D', 'P'];
const EDITED_IMAGE = ['Y', 'P', 'X', 'D'];

async function environment(t) {
  const env = createWaterfallEnv(t);
  env.priority.registerNewSource('X');
  env.db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
  env.prefs.set('waterfall_hotkeys', JSON.stringify(DEFAULT_BINDINGS));
  const view = { listTasks: () => [], taskDetail: () => null };
  const server = createServer(createHandler({
    routes: [
      ...createSettingsRoutes({ priority: env.priority, db: env.db, prefs: env.prefs }),
      ...createTaskRoutes({ view, prefs: env.prefs, db: env.db }),
    ],
  }));
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const request = async (method, path, body) => {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };
  const orders = () => ({
    image: env.priority.orderFor('image'), name: env.priority.orderFor('name'), tag: env.priority.orderFor('tag'),
  });
  const table = () => JSON.parse(env.prefs.get('waterfall_hotkeys'));
  const initial = orders();
  const pack = {
    format: 'grill-me-preferences',
    formatVersion: 1,
    preferences: { waterfall_hotkeys: IMPORTED_TABLE },
    sourcePriorities: { ...initial, name: IMPORTED_NAME },
  };
  const apply = (overwrite = ['waterfall_hotkeys', 'sourcePriorities']) =>
    request('POST', APPLY, { package: pack, overwrite });
  return { ...env, request, orders, table, initial, apply };
}

const saveClose = (env) => env.request('PATCH', HOTKEYS, { changes: { 'preview.close': 'Q' } });
const saveImage = (env) => env.request('PUT', PRIORITIES, { image: EDITED_IMAGE });

test('84 导入先落库、普通保存后到：未提交的动作与来源组保持导入值', async (t) => {
  const env = await environment(t);
  assert.equal((await env.apply()).status, 200);
  const saved = await saveClose(env);
  assert.equal(saved.status, 200);
  assert.deepEqual(JSON.parse(saved.body.value), { ...IMPORTED_TABLE, 'preview.close': 'Q' });
  assert.deepEqual(env.table(), { ...IMPORTED_TABLE, 'preview.close': 'Q' });

  const ordered = await saveImage(env);
  assert.equal(ordered.status, 200);
  const expected = { ...env.initial, image: EDITED_IMAGE, name: IMPORTED_NAME };
  assert.deepEqual(ordered.body, expected);
  assert.deepEqual(env.orders(), expected);
});

test('84 普通保存先落库、导入后到且选中覆盖：整项换成包内值', async (t) => {
  const env = await environment(t);
  await saveClose(env);
  await saveImage(env);
  assert.equal((await env.apply()).status, 200);
  assert.deepEqual(env.table(), IMPORTED_TABLE);
  assert.deepEqual(env.orders(), { ...env.initial, name: IMPORTED_NAME });
});

test('84 普通保存先落库、导入未选中覆盖：用户保存值保留并如实回报', async (t) => {
  const env = await environment(t);
  await saveClose(env);
  await saveImage(env);
  const applied = await env.apply([]);
  assert.deepEqual(applied.body.conflicts, ['waterfall_hotkeys', 'sourcePriorities']);
  assert.deepEqual(env.table(), { ...DEFAULT_BINDINGS, 'preview.close': 'Q' });
  assert.deepEqual(env.orders(), { ...env.initial, image: EDITED_IMAGE });
});

test('84 合并后不可用的改动整次拒绝，库不变', async (t) => {
  const env = await environment(t);
  await env.apply();
  const table = env.table();
  const orders = env.orders();
  for (const body of [
    { changes: { 'preview.close': 'N' } },
    { changes: { 'preview.zoom': 'Z' } },
    { changes: null },
    {},
  ]) {
    assert.equal((await env.request('PATCH', HOTKEYS, body)).status, 400, JSON.stringify(body));
    assert.deepEqual(env.table(), table);
  }
  for (const body of [null, [], { image: ['D', 'Y', 'P', 'X'] }, { tag: null }]) {
    assert.equal((await env.request('PUT', PRIORITIES, body)).status, 400, JSON.stringify(body));
    assert.deepEqual(env.orders(), orders);
  }
});

test('84 键位冲突只按服务端当前值判定，并回报原因', async (t) => {
  const env = await environment(t);
  // 默认表里 ArrowRight 被“下一张”占用；导入释放它之后，关闭键即可改用。
  assert.equal((await env.request('PATCH', HOTKEYS, { changes: { 'preview.close': 'ArrowRight' } })).body.conflict,
    'duplicate_key');
  await env.apply();
  const freed = await env.request('PATCH', HOTKEYS, { changes: { 'preview.close': 'ArrowRight' } });
  assert.equal(freed.status, 200);
  assert.deepEqual(env.table(), { ...IMPORTED_TABLE, 'preview.close': 'ArrowRight' });
});

test('84 黑名单增删并入当前已存名单，整份替换仍是整份', async (t) => {
  const env = await environment(t);
  const path = '/api/ui-prefs/waterfall_blacklist';
  const list = () => JSON.parse(env.prefs.get('waterfall_blacklist'));
  await env.request('PUT', path, { value: ['imported', 'old'] });
  const added = await env.request('PATCH', path, { changes: { add: ['mine', 'old'] } });
  assert.equal(added.status, 200);
  assert.deepEqual(JSON.parse(added.body.value), ['imported', 'old', 'mine']);
  await env.request('PATCH', path, { changes: { remove: ['old', 'absent'] } });
  assert.deepEqual(list(), ['imported', 'mine']);
  for (const body of [{}, { changes: null }, { changes: { add: 'x' } }, { changes: { add: [1] } }]) {
    assert.equal((await env.request('PATCH', path, body)).status, 400, JSON.stringify(body));
    assert.deepEqual(list(), ['imported', 'mine']);
  }
  await env.request('PUT', path, { value: 'only\nthese' });
  assert.deepEqual(list(), ['only', 'these']);
});

test('84 无已存键位表时以默认表为底并入改动', async (t) => {
  const env = await environment(t);
  env.db.exec("DELETE FROM ui_pref WHERE key = 'waterfall_hotkeys'");
  assert.equal((await saveClose(env)).status, 200);
  assert.deepEqual(env.table(), { ...DEFAULT_BINDINGS, 'preview.close': 'Q' });
});
