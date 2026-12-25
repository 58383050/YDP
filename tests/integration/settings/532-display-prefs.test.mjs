import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../../../src/server/db.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';
import { createUiPrefRoutes as createTaskRoutes } from '../../../src/server/crawl/ui-pref-routes.js';
import { readDisplayPrefs, writeDisplayPref } from '../../../src/web/waterfall/display-prefs-api.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';

const fields = [
  ['waterfall_masonry_layout', 'masonry', ['masonry', 'justified'], ['grid', '', null]],
  ['waterfall_justified_base_width', 340, [100, 1200], [99, 1201, 100.5, '340']],
  ['waterfall_thumb_sample', false, [false, true], ['true', 1, null]],
  ['waterfall_show_reso', false, [false, true], ['false', 0, {}]],
  ['waterfall_full_img_preload', false, [false, true], ['true', 1, []]],
  ['waterfall_preload_num', 1, [0, 5], [-1, 6, 0.5, '1']],
];

function endpoints(prefs) {
  const routes = createTaskRoutes({ view: {}, prefs }).filter(({ path }) => path === '/api/ui-prefs/:key');
  return {
    get: (key) => routes.find(({ method }) => method === 'GET').handler({ params: { key } }).value,
    put: (key, value) => routes.find(({ method }) => method === 'PUT').handler({
      params: { key }, body: { value },
    }).value,
  };
}

test('532 六项偏好默认、边界、拒绝非法值及重开数据库恢复', () => {
  const { prefs, dir } = createWaterfallEnv(test);
  const { get, put } = endpoints(prefs);
  for (const [key, defaultValue, valid, invalid] of fields) {
    assert.equal(get(key), defaultValue, key);
    for (const value of valid) {
      assert.equal(put(key, value), value, key);
      assert.equal(prefs.get(key), String(value), key);
    }
    for (const value of invalid) assert.throws(() => put(key, value), { status: 400 }, key);
    assert.equal(get(key), valid.at(-1), key);
  }
  const reopened = openDatabase(dir + '/wf.db');
  try {
    const stored = endpoints(createUiPrefs(reopened));
    for (const [key, , valid] of fields) assert.equal(stored.get(key), valid.at(-1), key);
  } finally {
    reopened.close();
  }
});

test('532 F06 前端共享读面读取五个现役键，写后通过同一读面回读 SQLite', async (t) => {
  const { prefs } = createWaterfallEnv(test);
  const { get, put } = endpoints(prefs);
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(url, /^\/api\/ui-prefs\//);
    const key = url.split('/').at(-1);
    calls.push(key);
    try {
      const value = options ? put(key, JSON.parse(options.body).value) : get(key);
      return Response.json({ key, value });
    } catch (error) {
      return Response.json({ error: error.message }, { status: error.status });
    }
  });
  assert.deepEqual(await readDisplayPrefs(), {
    layoutMode: 'masonry', justifiedBaseWidth: 340, thumbSample: false, showResolution: false,
    fullImagePreload: false, preloadCount: 1,
  });
  assert.equal(calls.length, 6);
  assert.equal(new Set(calls).size, 6);
  assert.ok(calls.includes('waterfall_thumb_sample'));
  assert.equal(await writeDisplayPref('preloadCount', 5), 5);
  await assert.rejects(writeDisplayPref('preloadCount', 6), /HTTP 400/);
  assert.equal((await readDisplayPrefs()).preloadCount, 5);
});

test('532 连续调宽立即预览，只串行提交当前值和最后值，失败回到已保存值', async () => {
  const { createDisplayEdits } = await import('../../../src/web/waterfall/display-prefs-api.js');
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
  assert.deepEqual(writes.map(w => w.value), [350, 340]);
  writes[1].reject(new Error('offline'));
  await assert.rejects(first, /offline/);
  assert.equal(edits.values[key], undefined);
});
