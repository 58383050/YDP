import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq28 无任务完成自动休眠且保留安全退出', () => {
  const powerSymbols = 'SetThreadExecutionState|powercfg|shutdown\\s+/|rundll32|powerSaveBlocker|hibernate|sleep';
  assert.deepEqual(scan.codeHits(scan.sourceFiles('src'), powerSymbols), [], '产品代码不得含电源/休眠调用');
  const scripts = JSON.parse(scan.read('package.json')).scripts ?? {};
  assert.deepEqual(Object.entries(scripts).filter(([, cmd]) => new RegExp(powerSymbols, 'i').test(cmd)), [], '脚本不得含电源/休眠调用');
  const limits = scan.read('src/server/platform/limits.js');
  assert.equal(new RegExp(powerSymbols, 'i').test(limits.slice(limits.indexOf('export const LIMITS'))), false, 'limits 不含电源/睡眠项');
  assert.equal(scan.pathHits('/api/exit').length > 0, true, '保留安全退出端点');
});
