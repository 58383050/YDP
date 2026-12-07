import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';

test('643 R-14 默认选 P，失效时依次回退 Y 和 D', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: 'p1', postedAt: 300, tags: [] });
  env.db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'Y', 'y1', 'available', NULL, 200)").run(workId);
  env.db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'D', 'd1', 'available', NULL, 100)").run(workId);
  for (const [source, pid] of [['P', 'p1'], ['Y', 'y1'], ['D', 'd1']]) {
    env.db.prepare('INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, NULL, NULL, ?)').run(workId, source, pid, '800x600', env.clock());
  }
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });
  const { items } = env.view.buildView({});
  assert.equal(items.length, 1);
  assert.equal(items[0].displaySource, 'P');
  assert.equal(items[0].sources[items[0].displayRowIndex].postedAt, 300);
  const invalidate = env.db.prepare("UPDATE work_source SET status = 'unavailable_confirmed' WHERE work_id = ? AND source = ?");
  invalidate.run(workId, 'P');
  assert.equal(env.view.buildView({}).items[0].displaySource, 'Y');
  assert.equal(env.view.buildView({}).items[0].sources[env.view.buildView({}).items[0].displayRowIndex].postedAt, 200);
  invalidate.run(workId, 'Y');
  assert.equal(env.view.buildView({}).items[0].displaySource, 'D');
  assert.deepEqual(env.priority.orderFor('tag'), ['Y', 'D', 'P']);
  assert.deepEqual(env.priority.orderFor('name'), ['Y', 'D', 'P']);
});
