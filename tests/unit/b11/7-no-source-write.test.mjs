import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq7 无源站收藏写入且保留本地下载与外链', () => {
  const writeRoutes = scan.pathHits('(favorite|bookmark|vote|like)').filter((entry) => {
    const file = entry.split(':')[0];
    const routePath = entry.slice(file.length + 1);
    return scan.writeRouteNearPath(file, routePath);
  });
  assert.deepEqual(writeRoutes, [], '不得注册写收藏/点赞/投票/收藏夹路由');

  const adapterDir = 'src/server/platform/adapters';
  const clients = ['yandere', 'danbooru', 'pixiv'].map((name) => `${adapterDir}/${name}.js`);
  for (const file of clients) {
    for (const key of scan.adapterKeys(file)) {
      assert.match(key, /^fetch[A-Z]/, `${file} 只导出 fetch* 读方法：${key}`);
    }
  }

  const httpGet = scan.read('src/server/platform/http-get.js');
  const entry = /export (?:async )?function httpGet\(([^)]*)\)/.exec(httpGet);
  assert.ok(entry);
  assert.equal(/method/.test(entry[1]), false, '统一出网函数不提供 method 参数');
  const end = httpGet.indexOf('export function httpPostForm', entry.index);
  assert.ok(end > entry.index);
  const functionBody = httpGet.slice(entry.index, end);
  assert.equal(/\bmethod\s*:/.test(scan.stripComments(functionBody)), false);
  assert.match(functionBody, /await request\(url, options\)/);
  // 反搜上传走独立表单入口，任何源站适配器都不能使用它。
  assert.deepEqual(scan.sourceFiles('src/server').filter(file => file !== 'src/server/platform/http-get.js'
    && /\bhttpPostForm\b/.test(scan.stripComments(scan.read(file)))), ['src/server/misc-search/iqdb.js']);

  const external = scan.read('src/web/waterfall/external-links.js');
  for (const name of ['postPageHref', 'sourceWorkHref', 'tagHref', 'openPostPage', 'openSourceWork', 'openTagPage']) {
    assert.equal(new RegExp(`export function ${name}\\b`).test(external), true, `保留外链导出 ${name}`);
  }
  assert.equal(scan.pathHits('/api/library/redownload').length > 0, true, '保留本地重下端点');
});
