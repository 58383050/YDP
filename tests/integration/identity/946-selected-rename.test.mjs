import test from 'node:test';
import assert from 'node:assert/strict';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';

test('946 selected folders are sampled first during startup name checks', async () => {
  const seen = [];
  await createStartupArtistRename({ identityRepo: { listSelection: () => [3] }, library: { repo: {
    listFolders: () => [1, 2, 3].map(artist_id => ({ artist_id })),
    listFiles(id) { seen.push(id); return []; },
  } } }).run();
  assert.deepEqual(seen, [3, 1, 2]);
});
