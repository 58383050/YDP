// seq 84（F01）：偏好包与写入端接受的值，必须是实际消费面能原样生效的值。
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { DEFAULT_BINDINGS, getBindings, loadBindings } from '../../../src/web/shell/hotkeys.js';
import { clearPrefs, createSharedApp, snapshotPrefsAndOrders } from './_app-process.mjs';

const PACKAGE = '/api/settings/preference-package';
const withoutClose = Object.fromEntries(
  Object.entries(DEFAULT_BINDINGS).filter(([action]) => action !== 'preview.close'),
);
const UNUSABLE = [
  ['waterfall_hotkeys', { 'preview.next': 'Z' }],
  ['waterfall_hotkeys', withoutClose],
  ['waterfall_hotkeys', { ...DEFAULT_BINDINGS, 'preview.zoom': 'Z' }],
  ['waterfall_hotkeys', { ...DEFAULT_BINDINGS, 'preview.next': 'Escape' }],
  ['waterfall_hotkeys', { ...DEFAULT_BINDINGS, 'preview.next': 'q' }],
  ['waterfall_theme', 'purple'],
  ['waterfall_strict', 'loose'],
  ['waterfall_columns', 11],
];

const getApp = createSharedApp(before, after, { prefix: 'r275-84-consumer-' });

beforeEach(() => {
  clearPrefs(getApp().db);
});

test('84 消费面用不了的值：写入端与偏好包一律拒绝，已有有效偏好不动', async () => {
  const { db, request } = getApp();
  for (const [key, value] of [
    ['waterfall_hotkeys', { ...DEFAULT_BINDINGS, 'preview.next': 'N' }],
    ['waterfall_theme', 'dark'],
    ['waterfall_strict', 'lenient'],
    ['waterfall_columns', 6],
  ]) {
    assert.equal((await request('PUT', `/api/ui-prefs/${key}`, { value })).status, 200, key);
  }
  const beforeSnap = snapshotPrefsAndOrders(db).prefs;
  const base = (await request('GET', PACKAGE)).body;
  for (const [key, value] of UNUSABLE) {
    const label = `${key}=${JSON.stringify(value)}`;
    assert.equal((await request('PUT', `/api/ui-prefs/${key}`, { value })).status, 400, label);
    const bad = { ...base, preferences: { [key]: value } };
    assert.equal((await request('POST', `${PACKAGE}/preview`, bad)).status, 400, label);
    assert.equal((await request('POST', `${PACKAGE}/apply`, { package: bad, overwrite: [key] })).status, 400, label);
    assert.deepEqual(snapshotPrefsAndOrders(db).prefs, beforeSnap, label);
  }
});

test('84 接受的键位表落库值就是界面生效值', async (t) => {
  const app = getApp();
  const base = (await app.request('GET', PACKAGE)).body;
  const pack = {
    ...base,
    preferences: { waterfall_hotkeys: { ...DEFAULT_BINDINGS, 'pageInput.submit': 'Shift+Ctrl+K' } },
  };
  const applied = await app.request('POST', `${PACKAGE}/apply`, { package: pack });
  assert.equal(applied.status, 200);
  const stored = (await app.request('GET', '/api/ui-prefs/waterfall_hotkeys')).body.value;
  assert.equal(JSON.parse(stored)['pageInput.submit'], 'Ctrl+Shift+K');

  const realFetch = globalThis.fetch;
  globalThis.fetch = (url, options) => realFetch(`${app.baseUrl}${url}`, options);
  t.after(() => { globalThis.fetch = realFetch; });
  assert.deepEqual(await loadBindings(), { ok: true, source: 'stored' });
  assert.deepEqual(getBindings(), JSON.parse(stored));
});
