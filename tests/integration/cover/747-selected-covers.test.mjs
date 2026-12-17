import test from 'node:test';
import assert from 'node:assert/strict';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { setImmediate as turn } from 'node:timers/promises';

test('747 selected covers lead within each viewport tier after a selection change', async () => {
  const seen = [];
  let selected = [2, 4, 6];
  const generator = createCoverGenerator({
    listSelection: () => selected,
    cache: { has: () => false, read: () => null },
    factsOf: workId => ({ workId, artistId: workId, versions: [{ source: 'Y', sourcePid: String(workId) }] }),
    priority: { pick: () => 'Y' }, concurrency: 1,
    clients: () => ({ fetchPosts({ tags }) {
      seen.push(tags);
      selected = [4, 5];
      return { ok: false, outcome: 'http_404' };
    } }),
  });
  const items = (...ids) => ids.map(workId => ({ workId }));
  generator.schedule({ visible: items(1, 2), imminent: items(3, 4), rest: items(6, 5) });
  await turn();
  assert.deepEqual(seen, ['id:2', 'id:1', 'id:4', 'id:3', 'id:5', 'id:6']);
});
