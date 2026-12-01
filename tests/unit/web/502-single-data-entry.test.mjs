import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ACTIONS } from '../../../src/web/shell/topbar-model.js';

test('502 顶栏仍为七项，数据管理不占第八个快捷入口', () => {
  assert.deepEqual(ACTIONS.map(({ id }) => id), [
    'artists', 'downloads', 's04', 'theme', 'fullscreen', 'settings', 'exit',
  ]);
});

test('502 数据管理页只由扩展设置的数据管理分区挂载', () => {
  const importers = readdirSync('src/web', { recursive: true })
    .map((name) => name.split(path.sep).join('/'))
    .filter((name) => /\.(vue|js)$/.test(name))
    .filter((name) => /from\s+['"][^'"]*DataManagementPage\.vue['"]/.test(readFileSync(`src/web/${name}`, 'utf8')));
  assert.deepEqual(importers, ['shell/settings-extension/DataSection.vue']);
});
