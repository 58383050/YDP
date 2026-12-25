import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-b11-seq7-' });

test('B11-seq7 无源站收藏写入且保留本地下载与外链', async () => {
  const srv = getServer();

  for (const routePath of [
    '/api/favorite',
    '/api/favorites',
    '/api/bookmark',
    '/api/bookmarks',
    '/api/vote',
    '/api/like',
    '/api/works/1/favorite',
    '/api/works/1/bookmark',
    '/api/works/1/vote',
    '/api/works/1/like',
    '/api/platform/favorite',
    '/api/platform/bookmark',
  ]) {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const res = await srv.request(method, routePath, {});
      assert.equal(res.status, 404, `不得注册写收藏/点赞/投票/收藏夹路由：${method} ${routePath}`);
    }
  }

  const redownload = await srv.request('POST', '/api/library/redownload', {});
  assert.equal(redownload.status, 400, '保留本地重下端点（缺参数返回 400 而非 404）');
  assert.equal(redownload.body?.error, 'rel_path_required');

  const external = await import('../../../src/web/waterfall/external-links.js');
  for (const name of ['postPageHref', 'sourceWorkHref', 'tagHref', 'openPostPage', 'openSourceWork', 'openTagPage']) {
    assert.equal(typeof external[name], 'function', `保留外链导出 ${name}`);
  }
  const card = {
    displaySource: 'Y',
    displayRowIndex: 0,
    sources: [{ source: 'Y', sourcePid: '42', siteOrigin: 'https://yande.re', originUrl: 'https://www.pixiv.net/artworks/42' }],
  };
  assert.equal(external.postPageHref(card), 'https://yande.re/post/show/42');
  assert.equal(external.sourceWorkHref(card), 'https://www.pixiv.net/artworks/42');
  assert.equal(external.tagHref(card, 'blue sky'), 'https://yande.re/post?tags=blue%20sky');

  const webDir = path.join(REPO_ROOT, 'src', 'web');
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return /\.(js|mjs|vue)$/.test(entry.name) ? [full] : [];
  });
  for (const file of walk(webDir)) {
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(/\/api\/(?:favorite|bookmark|vote|like)s?\b/i.test(text), false, `${path.relative(REPO_ROOT, file)} 不得调用源站收藏写接口`);
  }
});
