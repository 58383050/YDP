// 5（G-CAND-05 B）：取消多图 URL 清单/批量复制；保留单图下载、作品/标签原站外链与
// 已核实画师主页外链。负向面用真实导出/路由扫描，正向面用同一导出面核对。
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('5 不提供多图 URL 清单/批量复制导出入口或函数', () => {
  const files = [
    'src/web/waterfall/WaterfallPage.vue',
    'src/web/waterfall/PreviewDialog.vue',
    'src/web/waterfall/CardActions.vue',
    'src/web/waterfall/external-links.js',
  ];
  assert.deepEqual(
    scan.codeHits(files, '(copyUrls|exportUrls|urlList|batchUrls|多图URL|URL清单|批量复制)'),
    [],
    '不得出现多图 URL 汇总/复制/导出实现',
  );
});

test('5 保留单图下载与作品/标签原站外链', () => {
  const page = scan.read('src/web/waterfall/WaterfallPage.vue');
  assert.match(page, /downloadCard/, '单图下载入口保留');
  const actions = scan.read('src/web/waterfall/download-actions.js');
  assert.match(actions, /\/api\/download\/request/, '单图下载走既有请求端点');
  const links = scan.read('src/web/waterfall/external-links.js');
  for (const name of ['tagHref', 'postPageHref', 'sourceWorkHref']) {
    assert.match(links, new RegExp(`export function ${name}`), `${name} 外链构造保留`);
  }
});
