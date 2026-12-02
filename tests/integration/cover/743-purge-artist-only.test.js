// B06 M3 seq 743 (GM-149): 可指定某个画师手动清理普通封面缓存，非强制清空全站缓存；右键菜单接线实点击。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';
import { purgeArtistCover } from '../../../src/web/waterfall/cover-api.js';
import { onCoverChanged } from '../../../src/web/shell/cover-events.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('743 POST /api/cover/purge-artist 只清理目标画师缓存且无全站清空路由', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-743-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const cache = createCoverCache({ dataDir: dir });
  cache.write({ workId: 1, pageKey: null, artistId: 11, contentType: 'image/png', bytes: Buffer.from([1, 2]) });
  cache.write({ workId: 2, pageKey: null, artistId: 22, contentType: 'image/png', bytes: Buffer.from([3, 4]) });

  const generator = createCoverGenerator({
    cache,
    factsOf: () => null,
    priority: { pick: () => null },
    clients: () => ({}),
    session: () => null,
    readBytes: () => Buffer.alloc(0),
  });
  const routes = createCoverRoutes({ generator, viewItemsOf: () => [] });

  assert.equal(routes.some((r) => /purge[-_]?all|clear[-_]?all/i.test(r.path)), false, '不得存在全站清空路由');
  const purgeRoute = routes.find((r) => r.method === 'POST' && r.path === '/api/cover/purge-artist');
  assert.ok(purgeRoute);

  assert.throws(() => purgeRoute.handler({ body: { artistId: 'bad' }, res: { writeHead() {}, end() {} } }), (err) => err.status === 400);
  let status = 0;
  purgeRoute.handler({ body: { artistId: 11 }, res: { writeHead(n) { status = n; }, end() {} } });
  assert.equal(status, 204);
  assert.equal(cache.has(1, null), false);
  assert.equal(cache.has(2, null), true, '其他画师缓存保留');
});

test('743 右键菜单项「清理该画师封面缓存」调用 purgeArtistCover 并广播 artist-purged 事件', async (t) => {
  const menu = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/CardContextMenu.vue'), 'utf8');
  assert.match(menu, /清理该画师封面缓存/);
  assert.match(menu, /purgeArtistCover/);

  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });

  const calls = [];
  const events = [];
  const off = onCoverChanged((e) => events.push(e));
  t.after(off);

  globalThis.fetch = async (url, opts) => {
    calls.push({ url, method: opts.method, body: JSON.parse(opts.body) });
    return { ok: true, status: 204 };
  };
  const result = await purgeArtistCover(11);
  // B12-920：成功/失败回执由右键提示条消费，不再是死返回值。
  assert.equal(result, true, '成功回执供操作提示条使用');
  assert.deepEqual(calls, [{ url: '/api/cover/purge-artist', method: 'POST', body: { artistId: 11 } }]);
  assert.deepEqual(events, [{ kind: 'artist-purged', artistId: 11 }]);

  globalThis.fetch = async () => ({ ok: false, status: 500 });
  assert.equal(await purgeArtistCover(11), false, '失败回执如实返回，不假报成功');
  globalThis.fetch = async () => {
    throw new Error('offline');
  };
  assert.equal(await purgeArtistCover(11), false, '网络异常同样返回失败');
});
