import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);
const COMPARE_TOOL = /(?:image|version)[-_ ]?(?:compare|diff)|side[-_ ]?by[-_ ]?side|flicker|blink|compare[-_ ]?(opacity|offset|align|shift)|\u56fe\u7247\u7248\u672c\u5bf9\u7167|\u53e0\u56fe|\u5e76\u6392\u5bf9\u6bd4|\u95ea\u70c1\u5207\u6362/;

test('B11-seq1093 无独立版本对照工具，保留审核查看与真实配对证据路径', () => {
  const files = [...scan.webFiles(), ...scan.sourceFiles('src/server')];
  for (const file of files) {
    const text = scan.stripComments(scan.read(file));
    assert.equal(COMPARE_TOOL.test(text), false, `${file} 不得重建版本对照工具`);
  }

  const compareRoutes = scan.pathHits('(compare|version-compare|image-diff)');
  assert.deepEqual(compareRoutes, [], '不得注册独立对比页/对照工具路由');
  const backupDiff = scan.pathHits('/api/backup/diff');
  assert.deepEqual(backupDiff, ['src/server/backup/routes.js:/api/backup/diff'], '备份只读比对不是图片版本对照工具');

  const toolbar = scan.read('src/web/waterfall/PreviewToolbar.vue');
  assert.match(toolbar, /data-testid="preview-rotate"/);
  assert.match(toolbar, /data-testid="preview-close"/);
  assert.match(toolbar, /data-testid="preview-tags"/);

  const reviewRoutes = scan.read('src/server/attribution/routes.js');
  assert.match(reviewRoutes, /path: '\/api\/review\/items'/);
  assert.match(reviewRoutes, /path: '\/api\/review\/items\/:id\/decision'/);

  const comparator = scan.read('src/server/similarity/comparator.js');
  assert.match(comparator, /export function comparePair/);
  const executor = scan.read('src/server/similarity/executor.js');
  assert.match(executor, /comparePair/);
});
