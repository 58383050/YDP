import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('531 设置抽屉不提供原脚本注入或旧来源兼容开关', () => {
  const drawer = readFileSync('src/web/shell/SettingsDrawer.vue', 'utf8');
  assert.doesNotMatch(drawer, /credentialQuery|isYandereFetchByHtml|isHoldsFalse|脚本注入|站点兼容|界面语言/i);
});
