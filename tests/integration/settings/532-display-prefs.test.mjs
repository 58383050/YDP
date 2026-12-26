import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { createDisplayEdits, readDisplayPrefs, writeDisplayPref } from '../../../src/web/waterfall/display-prefs-api.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-532-display-' });

const fields = [
  ['waterfall_masonry_layout', 'masonry', ['masonry', 'justified'], ['grid', '', null]],
  ['waterfall_justified_base_width', 340, [100, 1200], [99, 1201, 100.5, '340']],
  ['waterfall_thumb_sample', false, [false, true], ['true', 1, null]],
  ['waterfall_show_reso', false, [false, true], ['false', 0, {}]],
  ['waterfall_full_img_preload', false, [false, true], ['true', 1, []]],
  ['waterfall_preload_num', 1, [0, 5], [-1, 6, 0.5, '1']],
];

test('532 六项偏好默认、边界、拒绝非法值及重启服务恢复', async () => {
  const app = getServer();
  const get = async (key) => {
    const res = await app.request('GET', `/api/ui-prefs/${key}`);
    assert.equal(res.status, 200, key);
    return res.body.value;
  };
  const put = (key, value) => app.request('PUT', `/api/ui-prefs/${key}`, { value });

  for (const [key, defaultValue, valid, invalid] of fields) {
    assert.equal(await get(key), defaultValue, key);
    for (const value of valid) {
      const saved = await put(key, value);
      assert.equal(saved.status, 200, key);
      assert.equal(saved.body.value, value, key);
      assert.equal(await get(key), value, key);
    }
    for (const value of invalid) {
      assert.equal((await put(key, value)).status, 400, `${key}=${JSON.stringify(value)}`);
    }
    assert.equal(await get(key), valid.at(-1), key);
  }

  await app.restart();
  for (const [key, , valid] of fields) {
    assert.equal(await get(key), valid.at(-1), key);
  }
});

test('532 F06 前端共享读面读取六个现役键，写后通过同一读面回读真实服务', async (t) => {
  const app = getServer();
  const db = app.openDb();
  db.exec('DELETE FROM ui_pref');
  const calls = [];
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });
  globalThis.fetch = async (url, options) => {
    if (typeof url === 'string' && url.startsWith('/api/ui-prefs/')) {
      calls.push(url.split('/').at(-1));
      return realFetch(`${app.baseUrl}${url}`, options);
    }
    return realFetch(url, options);
  };
  assert.deepEqual(await readDisplayPrefs(), {
    layoutMode: 'masonry',
    justifiedBaseWidth: 340,
    thumbSample: false,
    showResolution: false,
    fullImagePreload: false,
    preloadCount: 1,
  });
  assert.equal(calls.length, 6);
  assert.equal(new Set(calls).size, 6);
  assert.ok(calls.includes('waterfall_thumb_sample'));
  assert.equal(await writeDisplayPref('preloadCount', 5), 5);
  await assert.rejects(writeDisplayPref('preloadCount', 6), /HTTP 400/);
  assert.equal((await readDisplayPrefs()).preloadCount, 5);
});

test('532 连续调宽立即预览，只串行提交当前值和最后值，失败回到已保存值', async () => {
  const writes = [];
  const edits = createDisplayEdits((field, value) => new Promise((resolve, reject) => {
    writes.push({ field, value, resolve, reject });
  }));
  const key = 'justifiedBaseWidth';
  const first = edits.save(key, 350);
  edits.save(key, 380);
  edits.save(key, 340);
  assert.equal(edits.values[key], 340);
  assert.equal(writes.length, 1);
  writes[0].resolve(350);
  await Promise.resolve();
  assert.deepEqual(writes.map((w) => w.value), [350, 340]);
  writes[1].reject(new Error('offline'));
  await assert.rejects(first, /offline/);
  assert.equal(edits.values[key], undefined);
});
