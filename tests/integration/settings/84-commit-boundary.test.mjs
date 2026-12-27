// seq 84／1079（F02／F03）：普通保存只提交改过的动作与来源组，服务端并入当前值；
// 偏好包应用仍按用户选中的整项覆盖。请求次序即服务端处理次序，经真实进程 HTTP 路由。
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { DEFAULT_BINDINGS } from '../../../src/web/shell/hotkeys.js';
import {
  clearPrefs, createSharedApp, restorePriorities, seedSource, snapshotPrefsAndOrders,
} from './_app-process.mjs';

const HOTKEYS = '/api/ui-prefs/waterfall_hotkeys';
const PRIORITIES = '/api/settings/source-priorities';
const APPLY = '/api/settings/preference-package/apply';
const IMPORTED_TABLE = { ...DEFAULT_BINDINGS, 'preview.next': 'N' };
const IMPORTED_NAME = ['X', 'Y', 'D', 'P', 'G', 'R34'];
const EDITED_IMAGE = ['Y', 'P', 'X', 'D', 'G', 'R34'];

let initialOrders;
let initialPriorityBody;
const getApp = createSharedApp(before, after, {
  prefix: 'r275-84-commit-',
  setup: async ({ db, request }) => {
    seedSource(db, 'X', { state: 'active' });
    initialOrders = snapshotPrefsAndOrders(db).orders;
    const res = await request('GET', PRIORITIES);
    assert.equal(res.status, 200);
    initialPriorityBody = { image: res.body.image, name: res.body.name, tag: res.body.tag };
  },
});

beforeEach(() => {
  const { db } = getApp();
  clearPrefs(db);
  restorePriorities(db, initialOrders);
  db.prepare('INSERT INTO ui_pref (key, value) VALUES (?, ?)').run('waterfall_hotkeys', JSON.stringify(DEFAULT_BINDINGS));
});

const packOf = () => ({
  format: 'grill-me-preferences',
  formatVersion: 1,
  preferences: { waterfall_hotkeys: IMPORTED_TABLE },
  sourcePriorities: { ...initialPriorityBody, name: IMPORTED_NAME },
});

const apply = (request, overwrite = ['waterfall_hotkeys', 'sourcePriorities']) =>
  request('POST', APPLY, { package: packOf(), overwrite });
const ordersOf = async (request) => {
  const body = (await request('GET', PRIORITIES)).body;
  return { image: body.image, name: body.name, tag: body.tag };
};
const tableOf = (db) => JSON.parse(db.prepare("SELECT value FROM ui_pref WHERE key = 'waterfall_hotkeys'").get().value);
const saveClose = (request) => request('PATCH', HOTKEYS, { changes: { 'preview.close': 'Q' } });
const saveImage = (request) => request('PUT', PRIORITIES, { image: EDITED_IMAGE });

test('84 导入先落库、普通保存后到：未提交的动作与来源组保持导入值', async () => {
  const { db, request } = getApp();
  assert.equal((await apply(request)).status, 200);
  const saved = await saveClose(request);
  assert.equal(saved.status, 200);
  assert.deepEqual(JSON.parse(saved.body.value), { ...IMPORTED_TABLE, 'preview.close': 'Q' });
  assert.deepEqual(tableOf(db), { ...IMPORTED_TABLE, 'preview.close': 'Q' });

  const ordered = await saveImage(request);
  assert.equal(ordered.status, 200);
  const expected = { ...initialPriorityBody, image: EDITED_IMAGE, name: IMPORTED_NAME };
  assert.deepEqual(ordered.body, expected);
  assert.deepEqual(await ordersOf(request), expected);
});

test('84 普通保存先落库、导入后到且选中覆盖：整项换成包内值', async () => {
  const { db, request } = getApp();
  await saveClose(request);
  await saveImage(request);
  assert.equal((await apply(request)).status, 200);
  assert.deepEqual(tableOf(db), IMPORTED_TABLE);
  assert.deepEqual(await ordersOf(request), { ...initialPriorityBody, name: IMPORTED_NAME });
});

test('84 普通保存先落库、导入未选中覆盖：用户保存值保留并如实回报', async () => {
  const { db, request } = getApp();
  await saveClose(request);
  await saveImage(request);
  const applied = await apply(request, []);
  assert.deepEqual(applied.body.conflicts, ['waterfall_hotkeys', 'sourcePriorities']);
  assert.deepEqual(tableOf(db), { ...DEFAULT_BINDINGS, 'preview.close': 'Q' });
  assert.deepEqual(await ordersOf(request), { ...initialPriorityBody, image: EDITED_IMAGE });
});

test('84 合并后不可用的改动整次拒绝，库不变', async () => {
  const { db, request } = getApp();
  await apply(request);
  const table = tableOf(db);
  const orders = await ordersOf(request);
  for (const body of [
    { changes: { 'preview.close': 'N' } },
    { changes: { 'preview.zoom': 'Z' } },
    { changes: null },
    {},
  ]) {
    assert.equal((await request('PATCH', HOTKEYS, body)).status, 400, JSON.stringify(body));
    assert.deepEqual(tableOf(db), table);
  }
  for (const body of [null, [], { image: ['D', 'Y', 'P', 'X', 'G', 'R34'] }, { tag: null }]) {
    assert.equal((await request('PUT', PRIORITIES, body)).status, 400, JSON.stringify(body));
    assert.deepEqual(await ordersOf(request), orders);
  }
});

test('84 键位冲突只按服务端当前值判定，并回报原因', async () => {
  const { db, request } = getApp();
  // 默认表里 ArrowRight 被"下一张"占用；导入释放它之后，关闭键即可改用。
  assert.equal(
    (await request('PATCH', HOTKEYS, { changes: { 'preview.close': 'ArrowRight' } })).body.conflict,
    'duplicate_key',
  );
  await apply(request);
  const freed = await request('PATCH', HOTKEYS, { changes: { 'preview.close': 'ArrowRight' } });
  assert.equal(freed.status, 200);
  assert.deepEqual(tableOf(db), { ...IMPORTED_TABLE, 'preview.close': 'ArrowRight' });
});

test('84 黑名单增删并入当前已存名单，整份替换仍是整份', async () => {
  const { db, request } = getApp();
  const path = '/api/ui-prefs/waterfall_blacklist';
  const list = () => JSON.parse(db.prepare("SELECT value FROM ui_pref WHERE key = 'waterfall_blacklist'").get().value);
  await request('PUT', path, { value: ['imported', 'old'] });
  const added = await request('PATCH', path, { changes: { add: ['mine', 'old'] } });
  assert.equal(added.status, 200);
  assert.deepEqual(JSON.parse(added.body.value), ['imported', 'old', 'mine']);
  await request('PATCH', path, { changes: { remove: ['old', 'absent'] } });
  assert.deepEqual(list(), ['imported', 'mine']);
  for (const body of [{}, { changes: null }, { changes: { add: 'x' } }, { changes: { add: [1] } }]) {
    assert.equal((await request('PATCH', path, body)).status, 400, JSON.stringify(body));
    assert.deepEqual(list(), ['imported', 'mine']);
  }
  await request('PUT', path, { value: 'only\nthese' });
  assert.deepEqual(list(), ['only', 'these']);
});

test('84 无已存键位表时以默认表为底并入改动', async () => {
  const { db, request } = getApp();
  db.exec("DELETE FROM ui_pref WHERE key = 'waterfall_hotkeys'");
  assert.equal((await saveClose(request)).status, 200);
  assert.deepEqual(tableOf(db), { ...DEFAULT_BINDINGS, 'preview.close': 'Q' });
});
