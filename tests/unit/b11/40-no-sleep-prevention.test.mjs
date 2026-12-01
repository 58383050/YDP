import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq40 下载期间不阻止闲置睡眠且保留恢复链', () => {
  const powerSymbols = 'SetThreadExecutionState|powercfg|powerSaveBlocker|preventSleep|keepAwake|powerManagement';
  const downloadFiles = scan.sourceFiles('src/server/download');
  assert.ok(downloadFiles.length > 0, '下载域存在');
  assert.deepEqual(scan.codeHits([...downloadFiles, 'src/server/platform/limits.js'], powerSymbols), [], '下载域不得请求阻止睡眠');
  const startup = scan.read('src/server/crawl/startup.js');
  assert.equal(/register\(\)/.test(startup) && /scheduler\.recover\(\)/.test(startup) && /queue\.recover\(\)/.test(startup), true, '保留启动恢复');
  assert.equal(scan.pathHits('/api/exit').length > 0, true, '任务完成不自动睡眠：退出仍是显式端点');
});
