// B05 M5 整改 r4c（R2-B08）：瀑布流基础只有一处装配。组合根构造一次（marker 在此注入），
// HTTP 域消费同一实例，不自行重建 repository/orderProjection。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';
import { createReveal } from '../../../src/server/waterfall/reveal.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

test('684 瀑布流域只装配一次：marker 经组合根注入同一投影', async (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  // 边界作品本身保留、早于边界的隐藏（755 同口径）。
  const older = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 50 });
  const boundary = env.seed.work({ source: 'Y', sourcePid: '2', postedAt: 100 });
  const visible = env.seed.work({ source: 'Y', sourcePid: '3', postedAt: 200 });
  for (const workId of [older, boundary, visible]) {
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  }
  env.db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
    .run(artistId, 'Y', boundary, env.clock());

  const domain = createWaterfallDomain({
    db: env.db,
    identityRepo: env.identityRepo,
    crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo,
    adapterRegistry: env.adapterRegistry,
    markers: () => [{ artistId, platform: 'Y', boundaryWorkId: boundary }],
    clock: env.clock,
  });
  const routes = createWaterfallRoutes({
    domain,
    reveal: createReveal({ libraryRoot: () => env.libraryRepo.getConfig().libraryRoot }),
  });
  const server = http.createServer(createHandler({ routes, staticRoot: env.dir }));
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const res = await fetch(`http://127.0.0.1:${port}/api/waterfall?strict=strict`);
  assert.equal(res.status, 200);
  const { items } = await res.json();
  assert.deepEqual(items.map((item) => item.workId), [boundary, visible]);
});
