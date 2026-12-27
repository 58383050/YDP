// 61 (G-CAND-66)：不新增下载保存前的独立磁盘容量风险提醒。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-61-' });

test('61 下载 HTTP 接口无保存前磁盘容量风险提醒端点或字段', async () => {
  const srv = getServer();
  for (const [method, urlPath] of [
    ['GET', '/api/download/disk-warning'],
    ['POST', '/api/download/disk-warning'],
    ['GET', '/api/download/free-space'],
    ['GET', '/api/download/space-check'],
  ]) {
    const res = await srv.request(method, urlPath, method === 'POST' ? {} : undefined);
    assert.ok(res.status === 404 || res.status === 405, `禁止磁盘风险提醒端点：${method} ${urlPath}`);
  }

  for (const urlPath of ['/api/download/panel', '/api/download/history']) {
    const res = await srv.request('GET', urlPath);
    assert.equal(res.status, 200);
    assert.equal(/diskWarning|freeSpaceWarning|剩余空间|空间不足|磁盘容量/i.test(JSON.stringify(res.body)), false);
  }
});

test('61 前端下载入口无保存前磁盘容量风险提醒', () => {
  const files = [
    'src/web/waterfall/CardActions.vue',
    'src/web/waterfall/PreviewDialog.vue',
    'src/web/waterfall/DownloadPanel.vue',
  ];
  for (const rel of files) {
    const text = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.equal(/磁盘容量|剩余空间|空间不足|diskWarning|freeSpaceWarning/i.test(text), false, `${rel} 不得含磁盘容量风险提醒`);
  }
});
