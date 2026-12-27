import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';

test('594 backfill probes content keys in work order without scanning versions or sorting', async t => {
  const { db } = createWaterfallEnv(t);
  const prepare = db.prepare.bind(db);
  const plans = [];
  db.prepare = sql => {
    if (/FROM work_version\s+WHERE content_key\s*=/i.test(sql)) {
      plans.push(...prepare('EXPLAIN QUERY PLAN ' + sql).all('same', 'D').map(row => row.detail));
    }
    return prepare(sql);
  };
  const { runBackfill } = createBackfill(db);
  const add = (source, ids) => runBackfill(source, async () =>
    ids.map(sourcePid => ({ source, sourcePid, contentKey: 'same' })));
  const { results: [first, second] } = await add('Y', ['1', '2']);
  assert.notEqual(first.workId, second.workId);
  assert.equal((await add('D', ['3'])).results[0].workId, first.workId);
  assert.match(plans.join('\n'), /SEARCH work_version .*content_key=\?/);
  assert.doesNotMatch(plans.join('\n'), /SCAN|TEMP B-TREE/);
});

test('594 long backfill yields between committed records and preserves input order', async t => {
  const { db } = createWaterfallEnv(t);
  const records = Array.from({ length: 100 }, (_, i) => ({ source: 'Y', sourcePid: String(i + 1) }));
  let progress;
  const check = setImmediate(() => { progress = db.prepare('SELECT count(*) n FROM work_source').get().n; });
  const result = await createBackfill(db).runBackfill('Y', async () => records);
  clearImmediate(check);
  assert.ok(progress > 0 && progress < records.length, String(progress));
  assert.deepEqual(result.results.map(r => r.workId), records.map((_, i) => i + 1));
});

test('594 shared catalog egress records actual G, R34 and supplementary D sources', async () => {
  const tasks = [];
  const fetcher = createRecordFetcher({
    clients: () => ({ fetchPosts: async () => ({ ok: true, works: [] }) }),
    auxiliaryEgressOf: () => ({ port: 7897 }),
    observe: { taskRecorder(task) { tasks.push(task); } },
  });
  for (const site of ['G', 'R34']) await fetcher.fetchAccountRecords(site, 'artist');
  await fetcher.findDanbooru('123');
  assert.deepEqual(tasks.map(t => [t.category, t.source]), ['G', 'R34', 'D'].map(s => ['catalog', s]));
});
