// 30 (G-CAND-35)：不新增用户自定义原图下载带宽上限，不因此增加手动暂停能力。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import { createDownloadUnitService } from '../../../src/server/download/service.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('30 偏好键、限流配置、下载域与前端设置无用户自定义带宽上限与暂停', () => {
  const files = [
    'src/server/platform/ui-pref-catalog.js',
    'src/server/platform/limits.js',
    'src/server/download/transfer.js',
    'src/server/download/runner.js',
    'src/web/shell/SettingsDialog.vue',
  ];
  for (const rel of files) {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(/bandwidthLimit|speedLimit|throttleBytes|downloadBandwidth/i.test(text), false, `${rel} 不得含带宽上限配置`);
  }
  const routes = createDownloadRoutes({ service: createDownloadUnitService({}) });
  assert.equal(routes.some((r) => /pause|bandwidth|throttle/i.test(r.path)), false);
});
