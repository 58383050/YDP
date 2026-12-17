import test from 'node:test';
import assert from 'node:assert/strict';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';

test('832 startup yields to pending I/O before enumerating all artists', async () => {
  const folders = Array.from({ length: 921 }, (_, artist_id) => ({ artist_id, rel_path: String(artist_id) }));
  let reads = 0;
  const job = createStartupArtistRename({
    identityRepo: { listSelection: () => [] },
    library: { repo: {
      listFolders: () => folders, listFiles() { reads++; return []; },
    } },
  });
  const tick = new Promise(resolve => setImmediate(() => resolve(reads)));
  const result = job.run();
  assert.ok(await tick < folders.length);
  assert.equal((await result).skipped.length, folders.length);
});
