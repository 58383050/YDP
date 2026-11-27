// B07 M3 seq 517（G-CAND-538）：图库位置与迁移是「设置→数据管理」内的分区，不是并列入口或顶栏第八项。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hits, read, stripComments } from './_scan.js';

test('517 设置→数据管理页内挂载迁移分区，与备份/导入/检查/比较同页', () => {
  assert.match(read('src/web/shell/SettingsDrawer.vue'), /data-testid="data-management-toggle"[^>]*>数据管理</);
  const page = stripComments(read('src/web/settings/DataManagementPage.vue'));
  for (const panel of ['BackupPanel', 'ImportPanel', 'CheckPanel', 'DiffPanel', 'MigrationPanel']) {
    assert.match(page, new RegExp(`<${panel}[\\s/>]`), panel);
  }
  assert.match(read('src/web/settings/MigrationPanel.vue'), />图库位置与迁移</);
});

test('517 顶栏与设置首页没有并列的图库位置入口', () => {
  assert.deepEqual(hits('src/web/shell', /图库位置|MigrationPanel/), []);
});

test('517 分区读取真实当前路径，提供新路径输入与检查、切换状态', () => {
  const panel = read('src/web/settings/MigrationPanel.vue');
  for (const marker of [
    '/api/library/status', 'migration-current-gallery', 'migration-target-', '/api/migration/check',
    '/api/migration/status', 'migration-status',
  ]) {
    assert.ok(panel.includes(marker), marker);
  }
});
