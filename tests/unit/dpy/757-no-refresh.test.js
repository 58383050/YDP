import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../../integration/waterfall/_waterfall-fixture.js';
import { createDpyFoundation } from '../../../src/server/wiring/dpy.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';

test('757 DPY 成功后不触发瀑布流刷新：mark 期间不重建视图', (t) => {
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
  const domain = createWaterfallDomain({
    db: env.db, identityRepo: env.identityRepo, crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo, adapterRegistry: env.adapterRegistry,
    markers: () => dpy.repository.listMarkers([artistId]),
  });
  let viewCalls = 0;
  const original = domain.view.buildView;
  domain.view.buildView = (...args) => { viewCalls += 1; return original(...args); };
  computation.mark({ anchorWorkId: w1 });
  assert.equal(viewCalls, 0);
});
