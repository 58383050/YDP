import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';
import { createSnapshotStore } from '../../../src/server/waterfall/snapshot.js';

test('689 strict restores only clustered originals at the latest member, including same-byte peers', context => {
  const { db, seed, domain } = createWaterfallEnv(context);
  const artistId = seed.artist();
  const roundId = seed.round().id;
  const ids = [10, 20, 30, 40].map(postedAt => {
    const workId = seed.work({ source: 'D', sourcePid: postedAt, postedAt });
    seed.release({ roundId, artistId, source: 'D', workId });
    return workId;
  });
  for (const workId of ids.slice(2)) {
    const versionId = db.prepare('SELECT id FROM work_version WHERE work_id=?').get(workId).id;
    seed.localFile({ artistId, versionId, relPath: workId + '.jpg', owned: 1, present: 1, contentKey: String(workId).repeat(32) });
  }
  const members = [ids[0], ids[2]].map((workId, index) => ({ workId, pageKey: null, qualifiedNew: 1 - index }));
  const read = strict => domain.orderProjection.orderKeys({ artistIds: [artistId], strict,
    clustersOf: () => [{ id: 1, members }] }).map(entry => entry.card);
  for (const identical of [false, true]) {
    if (identical) db.prepare('UPDATE work_version SET content_key=? WHERE work_id=?').run(String(ids[2]).repeat(32), ids[0]);
    const cards = read('strict');
    assert.deepEqual(read('lenient'), cards);
    assert.deepEqual(cards.map(card => card.workId), [ids[1], ids[0], ids[2]]);
    assert.equal(cards[2].clusterSize, 2);
    assert.equal(statusBadge(cards[2]).label, '原图已有');
    assert.equal(read(null)[2].localOriginal, true);
    if (identical) {
      const repeated = domain.orderProjection.orderKeys({ artistIds: [artistId], strict: 'strict', clustersOf: () => [] });
      assert.deepEqual(repeated.map(entry => entry.card.workId), [ids[1], ids[0], ids[2]]);
      assert.equal(repeated[2].card.clusterSize, 2);
    }
  }
});

test('112 page boundary keeps a local group together and anchor seeks the same page', () => {
  const store = createSnapshotStore();
  const cards = Array.from({ length: 42 }, (_, workId) => ({ workId }));
  for (const card of cards.slice(39, 41)) Object.assign(card, { clusterId: 'c1', clusterSize: 2 });
  cards[40].localOriginal = true;
  const head = store.freeze(cards);
  assert.equal(head.items.length, 39);
  const next = store.seek({ ...head, page: 2 });
  assert.deepEqual(next.items.map(card => card.workId), [39, 40, 41]);
  assert.equal(store.anchorByCurrent(cards, 39).page, 2);
});

test('649 missing Pixiv date uses dated publication of the same work before pagination', context => {
  const { db, seed, domain } = createWaterfallEnv(context);
  const artistId = seed.artist();
  const roundId = seed.round().id;
  const early = seed.work({ source: 'P', sourcePid: 12, postedAt: null });
  db.prepare(`INSERT INTO work_source(work_id,source,source_pid,status,posted_at) VALUES(?,'D','45','available',10)`).run(early);
  const late = seed.work({ source: 'D', sourcePid: 13, postedAt: 20 });
  seed.release({ roundId, artistId, source: 'P', workId: early });
  seed.release({ roundId, artistId, source: 'D', workId: late });
  const entries = domain.orderProjection.orderKeys({ artistIds: [artistId], clustersOf: () => [] });
  assert.deepEqual(entries.map(entry => entry.key.postedAt), [10, 20]);
  assert.equal(entries[0].card.postedAt, 10);
});
