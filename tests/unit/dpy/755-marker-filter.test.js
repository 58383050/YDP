import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../../integration/waterfall/_waterfall-fixture.js';
import { createDpyFoundation } from '../../../src/server/wiring/dpy.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';

test('755 marker 生效：与边界同日视为已看隐藏，边界作品本身保留', (t) => {
  const env = createWaterfallEnv(t);
  const dpy = createDpyFoundation({ db: env.db, clock: env.clock });
  const artistId = env.seed.artist({});
  env.identityRepo.addAccount({ artistId, platform: 'Y', accountUid: 'uid-1' });
  const round = env.seed.round();
  const w0 = env.seed.work({ source: 'Y', sourcePid: '0', postedAt: 100 });
  const w1 = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 100 });
  const w2 = env.seed.work({ source: 'Y', sourcePid: '2', postedAt: 50 });
  const w3 = env.seed.work({ source: 'Y', sourcePid: '3', postedAt: 150 });
  for (const w of [w0, w1, w2, w3]) env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w });
  env.db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
    .run(artistId, 'Y', w0, env.clock());
  const domain = createWaterfallDomain({
    db: env.db, identityRepo: env.identityRepo, crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo, adapterRegistry: env.adapterRegistry,
    markers: () => dpy.repository.listMarkers([artistId]),
  });
  const { items } = domain.view.buildView({});
  assert.deepEqual(items.map((c) => c.workId), [w0, w3]);
});
