import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('527 顶栏设置挂载右侧 400px 临时抽屉', () => {
  const topBar = readFileSync('src/web/shell/TopBar.vue', 'utf8');
  assert.match(topBar, /<SettingsDrawer\b/);
  const drawer = readFileSync('src/web/shell/SettingsDrawer.vue', 'utf8');
  assert.match(drawer, /<v-navigation-drawer\b[^>]*\bwidth="400"[^>]*\btemporary\b[^>]*\bright\b/s);
});
