import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { DEFAULT_BINDINGS } from '../../../src/web/shell/hotkeys.js';
import {
  clearPrefs, restorePriorities, seedArtist, seedReleasedWork, seedSource,
  snapshotPrefsAndOrders, startApp,
} from './_app-process.mjs';

const BASE = '/api/settings/preference-package';
const PRIORITIES = '/api/settings/source-priorities';
const CHOSEN = {
  hd_preview_cache_max_bytes: 2 * 1024 * 1024,
  waterfall_hotkeys: { ...DEFAULT_BINDINGS, 'pageInput.submit': 'Space' },
  waterfall_masonry_layout: 'justified',
  waterfall_justified_base_width: 500,
  waterfall_thumb_sample: true,
  waterfall_show_reso: true,
  waterfall_full_img_preload: true,
  waterfall_preload_num: 3,
};
const REORDERED = {
  image: ['X', 'Y', 'P', 'D', 'G', 'R34'],
  name: ['Y', 'X', 'D', 'P', 'G', 'R34'],
  tag: ['Y', 'D', 'G', 'R34', 'X', 'P'],
};

let sourceApp;
let targetApp;
let initialOrders;
const getSource = () => sourceApp;
const getTarget = () => targetApp;

before(async () => {
  [sourceApp, targetApp] = await Promise.all([
    startApp(null, { prefix: 'r275-84-pkg-src-' }),
    startApp(null, { prefix: 'r275-84-pkg-dst-' }),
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

async function exportFrom(source) {
  for (const [key, value] of Object.entries(CHOSEN)) await save(source, key, value);
  assert.equal((await source.request('PUT', PRIORITIES, REORDERED)).status, 200);
  const res = await source.request('GET', BASE);
  assert.equal(res.status, 200);
  return JSON.parse(JSON.stringify(res.body));
}

test('84 导出包带格式识别信息，经预览与明确应用后可迁移偏好和来源排序原样到达新环境', async () => {
  const source = getSource();
  const target = getTarget();
  const file = await exportFrom(source);
  assert.equal(typeof file.format, 'string');
  assert.equal(typeof file.formatVersion, 'number');

  const preview = await target.request('POST', `${BASE}/preview`, file);
  assert.equal(preview.status, 200);
  assert.deepEqual(preview.body, { conflicts: ['sourcePriorities'], unsupported: [] });

  const applied = await target.request('POST', `${BASE}/apply`, {
    package: file,
    overwrite: ['sourcePriorities'],
  });
  assert.equal(applied.status, 200);
  for (const key of Object.keys(CHOSEN)) assert.equal(prefOf(target.db, key), prefOf(source.db, key), key);
  const orders = (await target.request('GET', PRIORITIES)).body;
  for (const dimension of ['image', 'name', 'tag']) {
    assert.deepEqual(orders[dimension], REORDERED[dimension], dimension);
  }

  await target.restart();
  for (const key of Object.keys(CHOSEN)) assert.equal(prefOf(target.db, key), prefOf(source.db, key), key);
  const persisted = (await target.request('GET', PRIORITIES)).body;
  for (const dimension of ['image', 'name', 'tag']) {
    assert.deepEqual(persisted[dimension], REORDERED[dimension], dimension);
  }
});

test('84 导出排除作品／画师历史、本地原图、图库路径与登录凭据', async () => {
  const env = getSource();
  const accountId = Number(env.db.prepare(
    `INSERT INTO platform_account (platform, account_uid, platform_username, status, created_at)
     VALUES ('P', 'uid-secret-9001', 'name-secret-9001', 'active', 1)`,
  ).run().lastInsertRowid);
  env.db.prepare(
    'INSERT INTO platform_credential (account_id, cipher, iv, updated_at) VALUES (?, ?, ?, 1)',
  ).run(accountId, 'CIPHER-SECRET-9001', 'IV-SECRET-9001');
  const artistId = seedArtist(env.db, { currentName: 'secret-artist' });
  seedReleasedWork(env.db, {
    artistId,
    sources: [{ source: 'Y', sourcePid: '778899001' }],
    tags: ['secret_work_tag'],
    metaSource: 'Y',
  });
  env.db.prepare(
    'INSERT INTO local_file (artist_id, rel_path, present, owned) VALUES (?, ?, 1, 1)',
  ).run(artistId, 'secret-artist/secret-original.png');
  await save(env, 'waterfall_anchor', '778899001555');

  const text = JSON.stringify((await env.request('GET', BASE)).body);
  for (const secret of [
    'uid-secret-9001', 'name-secret-9001', 'CIPHER-SECRET-9001', 'IV-SECRET-9001', '778899001',
    'secret_work_tag', 'secret-original', env.libraryRoot, env.dataDir, 'waterfall_anchor',
  ]) {
    assert.ok(!text.includes(secret), secret);
  }
});

test('84 导入前校验格式与版本，不兼容的包预览和应用都拒绝且零写入', async () => {
  const file = await exportFrom(getSource());
  const target = getTarget();
  const beforeSnap = snapshotPrefsAndOrders(target.db);
  for (const bad of [null, { ...file, format: 'other-format' }, { ...file, formatVersion: file.formatVersion + 1 }]) {
    assert.equal((await target.request('POST', `${BASE}/preview`, bad)).status, 400);
    assert.equal((await target.request('POST', `${BASE}/apply`, { package: bad })).status, 400);
    assert.deepEqual(snapshotPrefsAndOrders(target.db), beforeSnap);
  }
});

test('84 非法值或破坏固定相对次序的排序整包拒绝，不留部分写入', async () => {
  const file = await exportFrom(getSource());
  const target = getTarget();
  const beforeSnap = snapshotPrefsAndOrders(target.db);
  const badValue = { ...file, preferences: { ...file.preferences, waterfall_preload_num: 99 } };
  const badOrder = {
    ...file,
    sourcePriorities: { ...file.sourcePriorities, tag: ['P', 'Y', 'D', 'G', 'R34', 'X'] },
  };
  for (const bad of [badValue, badOrder]) {
    assert.equal(
      (await target.request('POST', `${BASE}/apply`, { package: bad, overwrite: ['sourcePriorities'] })).status,
      400,
    );
    assert.deepEqual(snapshotPrefsAndOrders(target.db), beforeSnap);
  }
});

test('84 预览只读；冲突项逐项列出，未经明确选择不覆盖', async () => {
  const source = getSource();
  const target = getTarget();
  const file = await exportFrom(source);
  await save(target, 'hd_preview_cache_max_bytes', 1024 * 1024);
  const kept = prefOf(target.db, 'hd_preview_cache_max_bytes');
  const orders = (await target.request('GET', PRIORITIES)).body.image;
  const beforeSnap = snapshotPrefsAndOrders(target.db);

  const preview = (await target.request('POST', `${BASE}/preview`, file)).body;
  assert.deepEqual(snapshotPrefsAndOrders(target.db), beforeSnap);
  assert.deepEqual([...preview.conflicts].sort(), ['hd_preview_cache_max_bytes', 'sourcePriorities']);

  assert.equal((await target.request('POST', `${BASE}/apply`, { package: file })).status, 200);
  assert.equal(prefOf(target.db, 'hd_preview_cache_max_bytes'), kept);
  assert.deepEqual((await target.request('GET', PRIORITIES)).body.image, orders);
  assert.equal(prefOf(target.db, 'waterfall_hotkeys'), prefOf(source.db, 'waterfall_hotkeys'));

  assert.equal((await target.request('POST', `${BASE}/apply`, {
    package: file,
    overwrite: ['hd_preview_cache_max_bytes'],
  })).status, 200);
  assert.equal(prefOf(target.db, 'hd_preview_cache_max_bytes'), prefOf(source.db, 'hd_preview_cache_max_bytes'));
  assert.deepEqual((await target.request('GET', PRIORITIES)).body.image, orders);
});

test('84 包内未知项与非偏好项列为不支持，应用时不写入', async () => {
  const file = await exportFrom(getSource());
  const target = getTarget();
  const tampered = {
    ...file,
    preferences: { ...file.preferences, waterfall_anchor: '123', platform_token: 'x' },
  };
  const preview = (await target.request('POST', `${BASE}/preview`, tampered)).body;
  assert.deepEqual([...preview.unsupported].sort(), ['platform_token', 'waterfall_anchor']);
  const applied = await target.request('POST', `${BASE}/apply`, {
    package: tampered,
    overwrite: ['waterfall_anchor', 'platform_token'],
  });
  assert.equal(applied.status, 200);
  assert.equal(prefOf(target.db, 'waterfall_anchor'), null);
  assert.equal(prefOf(target.db, 'platform_token'), null);
});
