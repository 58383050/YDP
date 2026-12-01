import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq33 无正式版检查/提醒且保留健康面', () => {
  assert.deepEqual(scan.pathHits('(update|upgrade|version-check|release)'), [], '不得注册更新检查/升级路由');
  assert.deepEqual(
    scan.codeHits(scan.sourceFiles('src'), 'checkUpdate|latestRelease|release/latest|autoUpdate|electron-updater|app-update'),
    [],
    '产品代码不得含版本检查符号',
  );
  const pkg = JSON.parse(scan.read('package.json'));
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  assert.deepEqual(Object.keys(deps).filter((name) => /updater|auto-update|update-check/i.test(name)), [], '无升级器依赖');
  assert.equal(scan.pathHits('/api/health').length > 0, true, '保留运行健康端点');
  assert.equal(scan.exists('src/web/dashboard'), true, '保留运行状态页');
});
