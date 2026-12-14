import test from 'node:test';
import assert from 'node:assert/strict';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { setImmediate as turn } from 'node:timers/promises';

test('747 blocked Y leaves D background cover runnable at concurrency one', async () => {
  const hold = Promise.withResolvers();
  const seen = [];
  const g = createCoverGenerator({
    cache: { has: () => false, read: () => null },
    factsOf: workId => ({ workId, artistId: 1, versions: [{ source: workId === 3 ? 'D' : 'Y', sourcePid: String(workId) }] }),
    priority: { pick: (_, has) => has('Y') ? 'Y' : 'D' },
    clients: source => ({ async fetchPosts({ tags }) {
      seen.push(source + tags);
      await hold.promise;
      return { ok: false, outcome: 'http_404' };
    } }),
    concurrency: 1,
  });
  g.schedule({ rest: [1,2,3].map(workId => ({ workId })) });
  await turn();
  try { assert.deepEqual(seen.sort(), ['Did:3','Yid:1']); }
  finally { hold.resolve(); await turn(); }
  assert.equal(g.busyCount(), 0);
});
