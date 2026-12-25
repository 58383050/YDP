import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import {
  createSharedApp, restorePriorities, seedAccount, seedArtist, seedSource, snapshotPrefsAndOrders,
} from './_app-process.mjs';

const SAVED = '/api/settings/source-priorities';
let initialOrders;
const getApp = createSharedApp(before, after, {
  prefix: 'r275-515-legacy-',
  setup: ({ db }) => {
    seedSource(db, 'X', { state: 'active' });
    initialOrders = snapshotPrefsAndOrders(db).orders;
  },
});

async function panelNameOf(request, artistId) {
  const panel = await request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  return panel.body.artists.find((row) => row.artistId === artistId)?.name;
}

function sourceNameMap(db, artistId) {
  const raw = JSON.parse(db.prepare('SELECT source_names FROM artist WHERE id = ?').get(artistId).source_names);
  const nameById = db.prepare('SELECT name FROM artist_name WHERE id = ?');
  return Object.fromEntries(Object.entries(raw).map(([key, id]) => [key, nameById.get(id).name]));
}

test('515 stored upper and lower case source keys give the same standard name after reordering', async () => {
  const { db, request } = getApp();
  restorePriorities(db, initialOrders);
  const legacy = seedArtist(db, { currentName: 'D-name', sourceNames: { d: 'D-name', X: 'X-name' } });
  const current = seedArtist(db, { currentName: 'D-name', sourceNames: { d: 'D-name', x: 'X-name' } });
  const res = await request('PUT', SAVED, {
    image: ['X', 'Y', 'P', 'D', 'G', 'R34'],
    name: ['X', 'Y', 'D', 'P', 'G', 'R34'],
    tag: ['Y', 'D', 'G', 'R34', 'X', 'P'],
  });
  assert.equal(res.status, 200);
  assert.deepEqual(
    [await panelNameOf(request, legacy), await panelNameOf(request, current)],
    ['X-name', 'X-name'],
  );
  restorePriorities(db, initialOrders);
});

test('515 renaming a D account keeps the higher-ranked name stored under an upper case key', async () => {
  const { db, request } = getApp();
  restorePriorities(db, initialOrders);
  const artistId = seedArtist(db, { currentName: 'Y original', sourceNames: { Y: 'Y original', D: 'D original' } });
  const accountId = seedAccount(db, { artistId, platform: 'D', accountUid: 'd1', displayName: 'D original' });
  const res = await request('PATCH', `/api/accounts/${accountId}`, { displayName: 'D renamed' });
  assert.equal(res.status, 200);
  assert.equal(await panelNameOf(request, artistId), 'Y original');
  assert.equal(sourceNameMap(db, artistId).d, 'D renamed');
});

test('515 coexisting cases read the lower case key and the next write leaves one key per source', async () => {
  const { db, request } = getApp();
  restorePriorities(db, initialOrders);
  const artistId = seedArtist(db, { currentName: 'D current', sourceNames: { d: 'D current', D: 'D shadowed' } });
  const accountId = seedAccount(db, { artistId, platform: 'D', accountUid: 'd2', displayName: 'D current' });
  assert.equal(await panelNameOf(request, artistId), 'D current');
  const res = await request('PATCH', `/api/accounts/${accountId}`, { displayName: 'D renamed' });
  assert.equal(res.status, 200);
  assert.equal(sourceNameMap(db, artistId).d, 'D renamed');
  const stored = db.prepare('SELECT source_names FROM artist WHERE id = ?').get(artistId).source_names;
  assert.deepEqual(Object.keys(JSON.parse(stored)), ['d']);
});
