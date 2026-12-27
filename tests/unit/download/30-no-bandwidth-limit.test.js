// 30 (G-CAND-35)：不新增用户自定义原图下载带宽上限，不因此增加手动暂停能力。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-30-' });

test('30 偏好键白名单与下载 HTTP 路由无用户自定义带宽上限与暂停入口', async () => {
  const srv = getServer();
  for (const key of [
    'bandwidthLimit',
    'speedLimit',
    'throttleBytes',
    'downloadBandwidth',
    'download_bandwidth_limit',
    'download_speed_limit',
  ]) {
    const getRes = await srv.request('GET', `/api/ui-prefs/${key}`);
    assert.equal(getRes.status, 404, `ui-prefs 不得登记带宽上限键：${key}`);
    const putRes = await srv.request('PUT', `/api/ui-prefs/${key}`, { value: 1024 });
    assert.equal(putRes.status, 404, `ui-prefs 不得允许写入带宽上限键：${key}`);
  }

  for (const [method, urlPath] of [
    ['POST', '/api/download/pause'],
    ['POST', '/api/download/bandwidth'],
    ['PUT', '/api/download/bandwidth'],
    ['POST', '/api/download/throttle'],
    ['POST', '/api/download/speed-limit'],
  ]) {
    const res = await srv.request(method, urlPath, {});
    assert.ok(res.status === 404 || res.status === 405, `禁止下载暂停/限速端点：${method} ${urlPath}`);
  }

  const panel = await srv.request('GET', '/api/download/panel');
  assert.equal(panel.status, 200);
  assert.equal(/bandwidthLimit|speedLimit|throttleBytes|downloadBandwidth/i.test(JSON.stringify(panel.body)), false);
});

test('30 前端设置抽屉不含带宽上限或暂停配置', () => {
  const text = fs.readFileSync(path.join(REPO_ROOT, 'src/web/shell/SettingsDrawer.vue'), 'utf8');
  assert.equal(/bandwidthLimit|speedLimit|throttleBytes|downloadBandwidth/i.test(text), false, 'SettingsDrawer.vue 不得含带宽上限配置');
});
