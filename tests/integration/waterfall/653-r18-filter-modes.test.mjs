import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';

test('653 R-18 严格参与 Y/P/D 历史边界，宽松只排除已下载', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const soloArtistId = env.seed.artist({ selected: false });
  const round = env.seed.round();
  const dpy = createDpyRepository(env.db, { clock: env.clock });
  const domain = createWaterfallDomain({
    db: env.db,
    identityRepo: env.identityRepo,
    crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo,
    adapterRegistry: env.adapterRegistry,
    markers: (artistIds) => dpy.listMarkers(artistIds),
  });
  const seed = (source, sourcePid, postedAt, ownerId = artistId) => {
    const workId = env.seed.work({ source, sourcePid, postedAt });
    env.seed.release({ roundId: round.id, artistId: ownerId, source, workId });
    return workId;
  };
  const seen = [];
  const visible = [];
  for (const source of ['Y', 'P', 'D']) {
    seen.push(seed(source, '1', 100));
    const boundary = seed(source, '2', 200);
    visible.push(boundary, seed(source, '3', 300));
    env.db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
      .run(artistId, source, boundary, env.clock());
  }
  const crossListed = seed('Y', '4', 400);
  env.db.prepare('INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, ?, ?, ?, ?)')
    .run(crossListed, 'D', '4', 'available', 100);
  seen.push(crossListed);
  const deleted = seed('Y', '5', 500);
  const present = seed('Y', '6', 500);
  for (const [workId, onDisk] of [[deleted, 0], [present, 1]]) {
    env.seed.localFile({
      artistId, relPath: `artist/${workId}.jpg`, owned: 1, present: onDisk,
      versionId: env.seed.versionIdOf(workId),
    });
  }
  const ids = (strict) => new Set(domain.view.buildView({ strict }).items.map((card) => card.workId));
  assert.deepEqual(ids('strict'), new Set([...visible, deleted]), '边界之前与在盘原图都隐藏，未被标为已看的已删除文件仍展示');
  assert.deepEqual(ids('lenient'), new Set([...seen, ...visible]), '历史作品可见，已下载的在盘和已删除文件均隐藏');
  const defaultOrder = domain.orderProjection.orderKeys({ artistIds: [artistId], clustersOf: () => [] });
  assert.deepEqual(new Set(defaultOrder.map(({ card }) => card.workId)), ids('lenient'));

  const soloSeen = seed('Y', '10', 100, soloArtistId);
  const soloBoundary = seed('Y', '11', 200, soloArtistId);
  env.db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
    .run(soloArtistId, 'Y', soloBoundary, env.clock());
  assert.deepEqual(env.identityRepo.listSelection(), [artistId]);
  const soloIds = (strict) => new Set(domain.view.buildView({ strict, artistId: soloArtistId }).items.map((card) => card.workId));
  assert.deepEqual(soloIds('strict'), new Set([soloBoundary]));
  assert.deepEqual(soloIds('lenient'), new Set([soloSeen, soloBoundary]));
});
