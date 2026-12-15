import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';
import { createCrawlStartup } from '../../../src/server/crawl/startup.js';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq40 下载期间不阻止闲置睡眠且保留恢复链', () => {
  const powerSymbols = 'SetThreadExecutionState|powercfg|powerSaveBlocker|preventSleep|keepAwake|powerManagement';
  const downloadFiles = scan.sourceFiles('src/server/download');
  assert.ok(downloadFiles.length > 0, '下载域存在');
  assert.deepEqual(scan.codeHits([...downloadFiles, 'src/server/platform/limits.js'], powerSymbols), [], '下载域不得请求阻止睡眠');
  const recovered = [];
  const startup = createCrawlStartup({
    scheduler: { recover: () => recovered.push('tasks') },
    queue: { recover: () => recovered.push('rescans') },
    rounds: { ensureStartupRound: () => ({ id: 1 }) },
    identityRepo: { listFetchScope: () => [] },
    publish() {},
  });
  startup.register();
  assert.deepEqual(recovered.sort(), ['rescans', 'tasks'], '保留启动恢复');
  assert.equal(scan.pathHits('/api/exit').length > 0, true, '任务完成不自动睡眠：退出仍是显式端点');
});
