import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq1106 无手动重启瀑布流入口，保留安全退出与受控自愈', () => {
  const restartRoutes = scan.pathHits('(restart|reboot)');
  assert.deepEqual(restartRoutes, [], '不得注册重启瀑布流路由');

  const serverText = scan.sourceFiles('src/server').map((file) => scan.read(file)).join('\n');
  assert.equal(/restartWaterfall|restartStream|manualRestart/i.test(serverText), false, '不得新增手动重启实现');

  const topbar = scan.read('src/web/shell/topbar-model.js');
  assert.deepEqual(scan.actionIds('src/web/shell/topbar-model.js'), [
    'misc-search', 'artists', 'downloads', 's04', 'theme', 'fullscreen', 'settings', 'exit',
  ], '右侧快捷区不得加入重启入口');
  assert.match(topbar, /id: 'exit'/);

  assert.match(topbar, /id: 'artists'.*testid: 'panel-toggle'/);
  assert.match(scan.read('src/web/shell/TopBar.vue'), /action === 'artists'\) togglePanel\(\)/);
  const webText = scan.webFiles().map((file) => scan.read(file)).join('\n');
  assert.equal(/data-testid=["'][^"']*restart/i.test(webText), false, '不得有重启按钮 testid');
  assert.equal(/restartCurrent|重启当前瀑布流/.test(webText), false, '不得有重启当前瀑布流文案');

  const refresh = scan.read('src/server/waterfall/routes.js');
  assert.match(refresh, /path: '\/api\/waterfall\/refresh'/);
  assert.match(refresh, /stale_view/);

  const lifecycle = scan.read('src/server/lifecycle/routes.js');
  assert.match(lifecycle, /path: '\/api\/exit'/);
  const startup = scan.read('src/server/crawl/startup.js');
  assert.match(startup, /scheduler\.recover\(\)/);
  assert.match(startup, /queue\.recover\(\)/);
  const exitFlow = scan.read('src/web/shell/exit-flow.js');
  assert.match(exitFlow, /fetch\('\/api\/exit'/);
  assert.equal(/beforeunload|addEventListener\(['"]unload/.test(exitFlow), false, '用户主动退出不得自动拉起');
});
