import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createEngine } from '../../../src/server/crawl/engine.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createVisitAdmission } from '../../../src/server/platform/works/metadata.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';

test('Y catalog signals completion once without querying D', async () => {
  const events = [];
  const fetcher = createRecordFetcher({
    clients: source => ({
      async fetchPosts() {
        events.push(source);
        return { ok: true, works: [{ sourcePid: '9001', originUrl: 'https://www.pixiv.net/artworks/777' }] };
      },
    }),
  });
  const records = await fetcher.fetchAccountRecords('Y', 'artist_y', undefined, {
    onCatalogFetched: () => events.push('done'),
  });
  assert.deepEqual(events, ['Y', 'done']);
  assert.deepEqual(records.map(row => row.sourcePid), ['9001']);
});

test('one Y slot serves both tiers without D requests', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());

  const identity = createIdentityRepository(db);
  const repository = createCrawlRepository(db);
  const rounds = createRounds({ repository, clock: () => 1000 });
  // Artist 1 is selected (Tier 1); Artist 2 is unselected (Tier 2).
  const artist1 = identity.createArtist({ status: 'confirmed' });
  const artist2 = identity.createArtist({ status: 'confirmed' });
  identity.addAccount({ artistId: artist1, platform: 'Y', accountUid: 'tag_y_1' });
  identity.addAccount({ artistId: artist2, platform: 'Y', accountUid: 'tag_y_2' });
  const scheduler = createScheduler({ repository, isSelected: (id) => id === artist1, clock: () => 1000 });
  const gates = createGates({ repository, clock: () => 1000 });
  const admission = createVisitAdmission(db, { now: () => 1000 });

  const round = repository.createRound({ batchId: 'batch-y-early', kind: 'incremental', startedAt: 1000 });
  scheduler.ensureTask({ roundId: round.id, artistId: artist1, scope: 'incremental' });
  scheduler.ensureTask({ roundId: round.id, artistId: artist2, scope: 'incremental' });

  const yFetched = [];
  const dStarted = [];
  const fetcher = createRecordFetcher({
    clients: (source) => {
      if (source === 'Y') {
        return {
          async fetchPosts({ tags }) {
            yFetched.push(tags);
            const idx = Number(tags.split('_').pop());
            return {
              ok: true,
              works: [{
                sourcePid: String(1000 + idx),
                contentKey: `md5_${idx}`,
                originUrl: `https://i.pximg.net/img-original/img/2026/01/01/${5000 + idx}_p0.jpg`,
                width: 800,
                height: 800,
              }],
            };
          },
        };
      }
      if (source === 'D') {
        return {
          async fetchPosts({ tags }) {
            dStarted.push(tags);
            return { ok: true, works: [] };
          },
        };
      }
      return null;
    },
  });

  const engine = createEngine({
    repository,
    rounds,
    scheduler,
    gates,
    admission,
    fetchRecords: fetcher.fetchAccountRecords,
    authorization: async () => null,
    pixivCapacity: () => 0,
    siteCapacity: (site) => (site === 'Y' ? 1 : 0),
    accountsOf: (artistId) => identity.listAccounts(artistId),
    pairs: {
      cover: async () => ({ ok: true }),
      similarity: async () => ({ ok: true }),
    },
    clock: () => 1000,
  });

  await engine.runTasks();
  assert.deepEqual(yFetched, ['tag_y_1', 'tag_y_2']);
  assert.deepEqual(dStarted, []);
  assert.deepEqual(db.prepare('SELECT source, source_pid FROM work_source ORDER BY source_pid').all()
    .map(row => [row.source, row.source_pid]), [['Y', '1001'], ['Y', '1002']]);
});
