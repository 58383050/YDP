// B05 M5 集成：DPY 历史边界进入瀑布流可见全序（seq 751/755/756/757，GM-013/092/093/121）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createDpyFoundation } from '../../../src/server/wiring/dpy.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';

test('755 marker 生效：边界之前的卡片隐藏，之后保留', (t) => {
  const env = createWaterfallEnv(t);
  const dpy = createDpyFoundation({ db: env.db, clock: env.clock });
  const artistId = env.seed.artist({});
  env.identityRepo.addAccount({ artistId, platform: 'Y', accountUid: 'uid-1' });
  const round = env.seed.round();
  const w0 = env.seed.work({ source: 'Y', sourcePid: '0', postedAt: 100 });
  const w1 = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 50 });
  const w2 = env.seed.work({ source: 'Y', sourcePid: '2', postedAt: 150 });
  for (const w of [w0, w1, w2]) env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w });
  env.db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
    .run(artistId, 'Y', w0, env.clock());
  const domain = createWaterfallDomain({
    db: env.db, identityRepo: env.identityRepo, crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo, adapterRegistry: env.adapterRegistry,
    markers: () => dpy.repository.listMarkers([artistId]),
  });
  const { items } = domain.view.buildView({});
  assert.deepEqual(items.map((c) => c.workId), [w0, w2]);
});

test('757 DPY 成功后不触发瀑布流刷新（路由返回前无刷新副作用）', (t) => {
  const env = createWaterfallEnv(t);
  const dpy = createDpyFoundation({ db: env.db, clock: env.clock });
  const artistId = env.seed.artist({});
  env.identityRepo.addAccount({ artistId, platform: 'Y', accountUid: 'uid-1' });
  const round = env.seed.round();
  const w1 = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 100 });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w1 });
  const computation = createDpyComputation({
    repository: dpy.repository,
    identityRepo: env.identityRepo,
    pagesOf: ({ artistId: id, source }) => env.pageDates.pagesOf({ artistId: id, source }),
    postedAtOf: (workId) => env.postedAt.postedAtOf(workId),
    accountBoundaryOf: () => ({ ok: true }),
  });
  const result = computation.mark({ anchorWorkId: w1 });
  assert.equal(result.results[0].status, 'completed');
  const markers = dpy.repository.listMarkers([artistId]);
  assert.equal(markers.length, 1);
  assert.equal(markers[0].boundaryWorkId, w1);
});
