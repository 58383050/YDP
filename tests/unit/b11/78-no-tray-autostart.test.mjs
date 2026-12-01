import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq78 无托盘/自启且退出不绑标签关闭', () => {
  const forbidden = 'Tray|tray|autoLaunch|autostart|shell:startup|setLoginItemSettings|CurrentVersion\\\\Run';
  assert.deepEqual(scan.codeHits(scan.sourceFiles('src'), forbidden), [], '产品代码不得含托盘/自启符号');
  const pkg = JSON.parse(scan.read('package.json'));
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  assert.equal('electron' in deps, false, '无 electron 托盘依赖');
  const exitFlow = scan.read('src/web/shell/exit-flow.js');
  assert.equal(/fetch\('\/api\/exit',\s*\{\s*method:\s*'POST'/.test(exitFlow), true, '保留显式退出流程');
  assert.equal(/beforeunload|unload/.test(exitFlow), false, '退出流程不挂标签关闭事件');
  const startup = scan.read('src/server/crawl/startup.js');
  assert.equal(/scheduler\.recover\(\)/.test(startup) && /queue\.recover\(\)/.test(startup), true, '保留后台恢复/常驻');
  assert.equal(scan.pathHits('/api/exit').length > 0, true, '保留安全退出端点');
});
