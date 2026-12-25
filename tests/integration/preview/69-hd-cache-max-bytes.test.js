// B06 M3 seq 69 (G-CAND-75): 高清原图预览临时缓存最大容量上限配置、合法性校验、缩小安全淘汰与无手动清空入口。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createUiPrefRoutes as createTaskRoutes } from '../../../src/server/crawl/ui-pref-routes.js';
import { openDatabase } from '../../../src/server/db.js';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import {
  HD_PREVIEW_CACHE_MAX_BYTES,
  parseHdPreviewCacheMaxBytes,
} from '../../../src/server/platform/ui-pref-catalog.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('69 hd_preview_cache_max_bytes 支持正整数持久化与重启恢复，非法值 400 不落库', () => {
  assert.equal(HD_PREVIEW_CACHE_MAX_BYTES, 'hd_preview_cache_max_bytes');
  const expectedDefault = 128 * 1024 * 1024;
  assert.equal(parseHdPreviewCacheMaxBytes(null), expectedDefault);

  const env = createWaterfallEnv(test);
  const routes = createTaskRoutes({ view: { listTasks: () => [], taskDetail: () => null }, prefs: env.prefs });
  const get = routes.find((r) => r.method === 'GET' && r.path === '/api/ui-prefs/:key');
  const put = routes.find((r) => r.method === 'PUT' && r.path === '/api/ui-prefs/:key');

  assert.deepEqual(get.handler({ params: { key: HD_PREVIEW_CACHE_MAX_BYTES } }), {
    key: HD_PREVIEW_CACHE_MAX_BYTES,
    value: String(expectedDefault),
  });

  const limit = 64 * 1024 * 1024;
  assert.deepEqual(put.handler({ params: { key: HD_PREVIEW_CACHE_MAX_BYTES }, body: { value: limit } }), {
    key: HD_PREVIEW_CACHE_MAX_BYTES,
    value: String(limit),
  });
  assert.deepEqual(get.handler({ params: { key: HD_PREVIEW_CACHE_MAX_BYTES } }), {
    key: HD_PREVIEW_CACHE_MAX_BYTES,
    value: String(limit),
  });

  for (const bad of [0, -1024, 1.5, '64MB', null, true]) {
    assert.throws(
      () => put.handler({ params: { key: HD_PREVIEW_CACHE_MAX_BYTES }, body: { value: bad } }),
      (err) => err.status === 400,
    );
  }
  assert.equal(get.handler({ params: { key: HD_PREVIEW_CACHE_MAX_BYTES } }).value, String(limit));

  const reopened = openDatabase(`${env.dir}/wf.db`);
  const row = reopened.prepare('SELECT value FROM ui_pref WHERE key = ?').get(HD_PREVIEW_CACHE_MAX_BYTES);
  reopened.close();
  assert.equal(row.value, String(limit));
  assert.equal(parseHdPreviewCacheMaxBytes(row.value), limit);
});

test('69 容量缩小时安全淘汰最久未用条目，且不中止在途预览或强制关闭已打开结果', async () => {
  let limitBytes = 30;
  let calls = 0;
  let releaseInflight;
  const cache = createPreviewCache({
    maxBytesOf: () => limitBytes,
    fetchPreview: ({ workId }) => {
      calls += 1;
      if (workId === 3) {
        return new Promise((resolve) => {
          releaseInflight = () => resolve({ ok: true, body: new Uint8Array(10), contentType: 'image/png' });
        });
      }
      return Promise.resolve({ ok: true, body: new Uint8Array(10), contentType: 'image/png' });
    },
  });

  const opened1 = await cache.get({ workId: 1 });
  await cache.get({ workId: 2 });
  const inflight3 = cache.get({ workId: 3 });

  // 缩小容量上限至 15 字节（仅容 1 条 10B）：在途不中断、已取得结果不变
  limitBytes = 15;
  releaseInflight();
  const res3 = await inflight3;
  assert.equal(opened1.ok, true);
  assert.equal(res3.ok, true);
  assert.equal(calls, 3);

  // 3 为最新保留；1 与 2 已被淘汰，重取 1 需重新上游
  await cache.get({ workId: 3 });
  assert.equal(calls, 3, '3 仍在缓存');
  await cache.get({ workId: 1 });
  assert.equal(calls, 4, '1 已按新上限淘汰');
});

test('69 GM-195 SettingsDrawer 提供上限配置项且不硬编码默认值、不提供清空高清缓存按钮', () => {
  const settings = fs.readFileSync(path.join(ROOT, 'src/web/shell/SettingsDrawer.vue'), 'utf8');
  const toolbar = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/PreviewToolbar.vue'), 'utf8');
  assert.match(settings, /hd_preview_cache_max_bytes/);
  assert.doesNotMatch(settings, /hdCacheMibDraft:\s*128|\b:\s*128\b/);
  assert.doesNotMatch(settings + toolbar, /清空高清缓存|清空预览缓存|clearPreviewCache|purgePreviewCache/);
});
