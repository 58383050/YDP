// 61 (G-CAND-66)：不新增下载保存前的独立磁盘容量风险提醒。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('61 下载服务、路由与前端入口无保存前磁盘容量风险提醒', () => {
  const files = [
    'src/server/download/service.js',
    'src/server/download/routes.js',
    'src/web/waterfall/CardActions.vue',
    'src/web/waterfall/PreviewDialog.vue',
    'src/web/waterfall/DownloadPanel.vue',
  ];
  for (const rel of files) {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(/磁盘容量|剩余空间|空间不足|diskWarning|freeSpaceWarning/i.test(text), false, `${rel} 不得含磁盘容量风险提醒`);
  }
});
