import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq8 无热门榜/作品池浏览入口且保留瀑布流外链', () => {
  assert.deepEqual(scan.pathHits('(popular|pool|ranking|hot|date-popular)'), [], '不得注册热门/作品池路由');
  const sourceOrder = scan.read('src/server/crawl/source-order.js');
  const keys = sourceOrder.match(/MAIN_SOURCE_KEYS\s*=\s*\[([^\]]+)\]/)?.[1] ?? '';
  assert.deepEqual([...keys.matchAll(/'([^']+)'/g)].map((m) => m[1]), ['Y', 'P', 'D'], '不得把热门/池加入主来源');
  const adapters = [
    'yandere.js', 'danbooru.js', 'gallery-booru.js', 'pixiv.js', 'registry.js',
  ].map((name) => `src/server/platform/adapters/${name}`);
  assert.deepEqual(scan.codeHits(adapters, '(popular|pool|ranking|hot|date-popular)'), [], '适配器不得抓热门/作品池');
  assert.deepEqual(
    scan.actionIds('src/web/shell/topbar-model.js'),
    ['misc-search', 'artists', 'downloads', 's04', 'theme', 'fullscreen', 'settings', 'exit'],
    '右侧快捷区无热门或作品池入口',
  );
  const dashboard = scan.read('src/web/dashboard/labels.js');
  assert.deepEqual(
    [...dashboard.matchAll(/\{\s*key:\s*'([^']+)',\s*label:/g)].map((m) => m[1]),
    ['ports', 'tasks', 'results', 'runtime'],
    'S04 四页签保持不变',
  );
  assert.equal(scan.exists('src/web/waterfall/WaterfallCard.vue'), true, '保留瀑布流卡片');
  assert.equal(scan.exists('src/web/waterfall/external-links.js'), true, '保留原站外链');
});

test('B11-seq8 保留已核实来源主页直达（不因取消热门/池而删除）', () => {
  assert.equal(scan.exists('src/server/identity/account-homepage.js'), true, '已核实主页读取面存在');
  const buttons = scan.read('src/web/artist-panel/SourceButtons.vue');
  assert.match(buttons, /:href="item\.homepageUrl/, '已核实主页成为真实链接');
  const query = scan.read('src/server/artist-panel/query.js');
  assert.match(query, /verifiedHomepageUrl/, '读取面只取绑定证据中的已核实主页');
});
