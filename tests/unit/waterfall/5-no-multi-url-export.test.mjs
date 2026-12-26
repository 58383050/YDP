// 5（G-CAND-05 B）：取消多图 URL 清单/批量复制；保留单图下载、作品/标签原站外链与已核实画师主页外链。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';
import { tagHref, postPageHref, sourceWorkHref } from '../../../src/web/waterfall/external-links.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-5-' });

test('5 不提供多图 URL 清单/批量复制接口与前端入口', async () => {
  const srv = getServer();
  for (const [method, urlPath] of [
    ['GET', '/api/waterfall/export-urls'],
    ['POST', '/api/waterfall/export-urls'],
    ['POST', '/api/waterfall/urls'],
    ['POST', '/api/waterfall/batch-urls'],
    ['POST', '/api/download/batch'],
  ]) {
    const res = await srv.request(method, urlPath, method === 'POST' ? {} : undefined);
    assert.ok(res.status === 404 || res.status === 405, `不得提供多图 URL 导出/批量复制接口：${method} ${urlPath}`);
  }

  const files = [
    'src/web/waterfall/WaterfallPage.vue',
    'src/web/waterfall/PreviewDialog.vue',
    'src/web/waterfall/CardActions.vue',
    'src/web/waterfall/external-links.js',
  ];
  const pattern = /copyUrls|exportUrls|urlList|batchUrls|多图URL|URL清单|批量复制/;
  for (const rel of files) {
    const raw = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    const codeOnly = raw.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
    assert.equal(pattern.test(codeOnly), false, `${rel} 不得出现多图 URL 汇总/复制/导出实现`);
  }
});

test('5 保留单图下载接口与作品/标签原站外链构造', async () => {
  const srv = getServer();
  const dlBatch = await srv.request('POST', '/api/download/request', { items: [{ workId: 1 }] });
  assert.equal(dlBatch.status, 400, '单图下载入口存在且拒绝批量请求');
  assert.match(dlBatch.text, /batch_not_supported/);

  assert.equal(typeof tagHref, 'function');
  assert.equal(typeof postPageHref, 'function');
  assert.equal(typeof sourceWorkHref, 'function');

  const page = fs.readFileSync(path.join(REPO_ROOT, 'src/web/waterfall/WaterfallPage.vue'), 'utf8');
  assert.match(page, /downloadCard/, '单图下载入口保留');
  const actions = fs.readFileSync(path.join(REPO_ROOT, 'src/web/waterfall/download-actions.js'), 'utf8');
  assert.match(actions, /\/api\/download\/request/, '单图下载走既有请求端点');
});
