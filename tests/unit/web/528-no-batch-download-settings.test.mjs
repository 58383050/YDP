import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('528 设置抽屉不提供旧下载方式、子目录、批量打包或网速限制', () => {
  const drawer = readFileSync('src/web/shell/SettingsDrawer.vue', 'utf8');
  assert.doesNotMatch(drawer, /downloadBy|isDLSubpath|Tampermonkey|FileSystemAccess|批量下载|打包下载|网速限制/i);
});
