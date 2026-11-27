// B06 M3 seq 740 (GM-120): 断网且封面未缓存时返回 cover_unavailable / 显示占位，不清空作品卡片。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';
import { fetchCoverBlob } from '../../../src/web/waterfall/cover-api.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('740 断网且无缓存时 GET /api/cover/:workId 返回 404 cover_unavailable，且不写缓存', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-740-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: () => ({
      workId: 10,
      artistId: 1,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'Y', sourcePid: '100', page_key: null, content_key: null, status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({
      fetchPosts: async () => ({ ok: false, outcome: 'connection', works: [] }),
    }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
    scheduleTimer: () => 1,
  });

  const routes = createCoverRoutes({ generator });
  const getCover = routes.find((r) => r.method === 'GET' && r.path === '/api/cover/:workId');
  await assert.rejects(
    () => getCover.handler({ params: { workId: '10' }, query: new URLSearchParams(), res: {} }),
    (err) => err.status === 404 && err.payload?.error === 'cover_unavailable',
  );
  assert.equal(cache.has(10, null), false);
});

test('740 前端 fetchCoverBlob 断网/404 返回 null 且 WaterfallCard 保持占位不清空卡片', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });

  globalThis.fetch = async () => ({ ok: false, status: 404 });
  assert.equal(await fetchCoverBlob({ workId: 10, pageKey: null }), null);

  globalThis.fetch = async () => { throw new Error('network_down'); };
  assert.equal(await fetchCoverBlob({ workId: 10, pageKey: null }), null);

  const cardVue = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallCard.vue'), 'utf8');
  assert.match(cardVue, /<img[\s\S]*v-if="coverUrl"/);
  assert.match(cardVue, /<div[\s\S]*v-else[\s\S]*data-testid="card-cover"/);
  assert.match(cardVue, /fetchCoverBlob/);
});
