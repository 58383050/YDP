// seq 84（F01）：偏好包与写入端接受的值，必须是实际消费面能原样生效的值。
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validatePrefValue } from '../../../src/server/platform/ui-pref-catalog.js';
import { createPreferencePackage } from '../../../src/server/settings/preference-package.js';
import { DEFAULT_BINDINGS, getBindings, loadBindings } from '../../../src/web/shell/hotkeys.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';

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

function environment(t) {
  const env = createWaterfallEnv(t);
  const pack = createPreferencePackage({ db: env.db, prefs: env.prefs, priority: env.priority });
  const snapshot = () => env.db.prepare('SELECT key, value FROM ui_pref ORDER BY key').all();
  return { ...env, pack, snapshot };
}

test('84 消费面用不了的值：写入端与偏好包一律拒绝，已有有效偏好不动', (t) => {
  const env = environment(t);
  for (const [key, value] of [
    ['waterfall_hotkeys', { ...DEFAULT_BINDINGS, 'preview.next': 'N' }],
    ['waterfall_theme', 'dark'],
    ['waterfall_strict', 'lenient'],
    ['waterfall_columns', 6],
  ]) {
    env.prefs.set(key, validatePrefValue(key, value));
  }
  const before = env.snapshot();
  const base = env.pack.exportPreferences();
  for (const [key, value] of UNUSABLE) {
    const label = `${key}=${JSON.stringify(value)}`;
    assert.throws(() => validatePrefValue(key, value), { status: 400 }, label);
    const bad = { ...base, preferences: { [key]: value } };
    assert.throws(() => env.pack.previewImport(bad), { status: 400 }, label);
    assert.throws(() => env.pack.applyImport(bad, { overwrite: [key] }), { status: 400 }, label);
    assert.deepEqual(env.snapshot(), before, label);
  }
});

test('84 接受的键位表落库值就是界面生效值', async (t) => {
  const env = environment(t);
  const pack = {
    ...env.pack.exportPreferences(),
    preferences: { waterfall_hotkeys: { ...DEFAULT_BINDINGS, 'pageInput.submit': 'Shift+Ctrl+K' } },
  };
  env.pack.applyImport(pack);
  const stored = env.prefs.get('waterfall_hotkeys');
  assert.equal(JSON.parse(stored)['pageInput.submit'], 'Ctrl+Shift+K');

  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ value: stored }) });
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  assert.deepEqual(await loadBindings(), { ok: true, source: 'stored' });
  assert.deepEqual(getBindings(), JSON.parse(stored));
});
