// B06 M3 seq 69 (G-CAND-75): 高清原图预览临时缓存最大容量上限配置、合法性校验、缩小安全淘汰与无手动清空入口。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';
import { createPreviewCache } from '../../../src/server/preview/cache.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const HD_PREF_KEY = 'hd_preview_cache_max_bytes';
const EXPECTED_DEFAULT = 128 * 1024 * 1024;

test('69 hd_preview_cache_max_bytes 支持正整数持久化与重启恢复，非法值 400 不落库', async (t) => {
  const srv = await startServer(t);

  assert.deepEqual(
    (await srv.request('GET', `/api/ui-prefs/${HD_PREF_KEY}`)).body,
    { key: HD_PREF_KEY, value: String(EXPECTED_DEFAULT) },
  );

  const limit = 64 * 1024 * 1024;
  const saved = await srv.request('PUT', `/api/ui-prefs/${HD_PREF_KEY}`, { value: limit });
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.body, { key: HD_PREF_KEY, value: String(limit) });
  assert.deepEqual(
    (await srv.request('GET', `/api/ui-prefs/${HD_PREF_KEY}`)).body,
    { key: HD_PREF_KEY, value: String(limit) },
  );

  for (const bad of [0, -1024, 1.5, '64MB', null, true]) {
    assert.equal(
      (await srv.request('PUT', `/api/ui-prefs/${HD_PREF_KEY}`, { value: bad })).status,
      400,
    );
  }
  assert.equal((await srv.request('GET', `/api/ui-prefs/${HD_PREF_KEY}`)).body.value, String(limit));

  // 真重启验证持久化恢复与落库事实。
  await srv.restart();
  assert.equal((await srv.request('GET', `/api/ui-prefs/${HD_PREF_KEY}`)).body.value, String(limit));
  const db = srv.openDb({ readOnly: true });
  const row = db.prepare('SELECT value FROM ui_pref WHERE key = ?').get(HD_PREF_KEY);
  db.close();
  assert.equal(row.value, String(limit));

  // 确认无手动清空高清预览缓存路由。
  assert.equal((await srv.request('POST', '/api/preview/clear', {})).status, 404);
  assert.equal((await srv.request('POST', '/api/preview/purge', {})).status, 404);
  assert.equal((await srv.request('DELETE', '/api/preview/cache')).status, 404);
});

// 说明：本用例强依赖动态切换 limitBytes 与在途 Promise 栅栏以验证缩小容量不中断在途请求，
// 无法由无注入黑盒进程等价触发，故保留内部缓存模块验证。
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

  limitBytes = 15;
  releaseInflight();
  const res3 = await inflight3;
  assert.equal(opened1.ok, true);
  assert.equal(res3.ok, true);
  assert.equal(calls, 3);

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
