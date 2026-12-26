import test from 'node:test';
import assert from 'node:assert/strict';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { setImmediate as turn } from 'node:timers/promises';

test('747 a cold view bounds speculative work and keeps newly visible covers runnable', async () => {
  const hold = Promise.withResolvers();
  const started = [];
  const generator = createCoverGenerator({
    cache: { has: () => false, read: () => null },
    factsOf: workId => ({ workId, artistId: 1, versions: [{ source: 'Y', sourcePid: String(workId) }] }),
    priority: { pick: () => 'Y' },
    clients: () => ({ async fetchPosts({ tags }) {
      started.push(tags);
      await hold.promise;
      return { ok: false, outcome: 'http_404' };
    } }),
  });
  generator.schedule({ rest: Array.from({ length: 96 }, (_, i) => ({ workId: i + 1 })) });
  try {
    await turn();
    await turn();
    assert.equal(started.length, 24);
    assert.equal(generator.queueStats().queued, 72);
    generator.schedule({ visible: [{ workId: 96 }] });
    await turn();
    assert.equal(started.at(-1), 'id:96');
  } finally {
    hold.resolve();
    await turn();
  }
  assert.equal(started.length, 96);
  assert.equal(new Set(started).size, 96);
  assert.equal(generator.busyCount(), 0);
});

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

test('747 非 P 站不再被封面队列限制为两路', async () => {
  const hold = Promise.withResolvers();
  const seen = [];
  const generator = createCoverGenerator({
    cache: { has: () => false, read: () => null },
    factsOf: workId => ({ artistId: 1, versions: [{ source: 'Y', sourcePid: String(workId) }] }),
    priority: { pick: () => 'Y' },
    clients: () => ({ async fetchPosts({ tags }) {
      seen.push(tags);
      await hold.promise;
      return { ok: false, outcome: 'http_404' };
    } }),
  });
  generator.schedule({ rest: [1, 2, 3, 4].map(workId => ({ workId })) });
  await turn();
  hold.resolve();
  assert.deepEqual(seen, ['id:1', 'id:2', 'id:3', 'id:4']);
  await turn();
  assert.equal(generator.busyCount(), 0);
});
