import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-86-' });

test('86 既有设置逐项更改保留：改一项不改动其他项', async () => {
  const { request } = getServer();
  const get = async (key) => (await request('GET', `/api/ui-prefs/${key}`)).body.value;
  const put = (key, value) => request('PUT', `/api/ui-prefs/${key}`, { value });
  assert.equal((await put('waterfall_show_reso', true)).status, 200);
  assert.equal((await put('waterfall_preload_num', 4)).status, 200);
  assert.equal((await put('waterfall_show_reso', false)).status, 200);
  assert.equal(await get('waterfall_show_reso'), false);
  assert.equal(await get('waterfall_preload_num'), 4);
});

test('86 偏好与设置端点没有整体重置或恢复默认动作', async () => {
  const { request } = getServer();
  const resetPaths = [
    '/api/ui-prefs/reset',
    '/api/ui-prefs/restore-default',
    '/api/ui-prefs/restore-defaults',
    '/api/ui-prefs/defaults',
    '/api/settings/reset',
    '/api/settings/restore-default',
    '/api/settings/restore-defaults',
    '/api/settings/defaults',
    '/api/settings/source-priorities/reset',
    '/api/settings/source-priorities/defaults',
    '/api/settings/preference-package/reset',
  ];
  for (const urlPath of resetPaths) {
    for (const method of ['GET', 'POST', 'PUT', 'DELETE']) {
      const res = await request(method, urlPath, method === 'POST' || method === 'PUT' ? {} : undefined);
      assert.ok(res.status === 404 || res.status === 405, `${method} ${urlPath} returned ${res.status}`);
    }
  }
  const deletePaths = [
    '/api/ui-prefs',
    '/api/ui-prefs/waterfall_show_reso',
    '/api/settings',
    '/api/settings/source-priorities',
    '/api/settings/preference-package',
  ];
  for (const urlPath of deletePaths) {
    const res = await request('DELETE', urlPath);
    assert.ok(res.status === 404 || res.status === 405, `DELETE ${urlPath} returned ${res.status}`);
  }
});

test('86 设置抽屉与扩展设置界面没有一键恢复全部默认入口', () => {
  const extension = 'src/web/shell/settings-extension';
  const files = [
    'src/web/shell/SettingsDrawer.vue',
    ...readdirSync(extension).filter((name) => name.endsWith('.vue')).map((name) => `${extension}/${name}`),
  ];
  for (const file of files) {
    assert.doesNotMatch(
      readFileSync(file, 'utf8'),
      /(一键|全部|所有)[^<\n]{0,8}(默认|重置)|恢复默认(设置|偏好)|重置(设置|偏好)/,
      file,
    );
  }
});
