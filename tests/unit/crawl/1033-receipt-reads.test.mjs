import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from './_crawl-fixture.js';

test('1033 cover completion only parses new events and rollback never replaces the latest receipt', context => {
  const { repository, rounds, scheduler, db } = setupCrawl(context);
  const roundId = rounds.ensureStartupRound().id;
  const { task } = scheduler.ensureTask({ roundId, artistId: 1, scope: 'incremental' });
  const add = (sourcePid, pendingWorks) => repository.appendTaskEvent({ taskId: task.id, ts: 1, kind: 'pair',
    detail: { source: 'Y', sourcePid, pendingWorks, similarityOk: !pendingWorks.length } });
  for (let pid = 1; pid <= 100; pid++) add(String(pid), [pid, 101]);
  const awaiting = id => repository.listPairReceiptsAwaitingCover(id);
  assert.equal(awaiting(101).length, 100);
  const parse = context.mock.method(JSON, 'parse');
  add('1', [102]);
  assert.equal(awaiting(1).length, 0);
  assert.equal(awaiting(101).length, 99);
  assert.equal(awaiting(102).length, 1);
  assert.ok(parse.mock.callCount() < 10);
  assert.throws(() => repository.transaction(() => {
    add('1', []);
    assert.equal(awaiting(102).length, 0);
    throw Error('rollback');
  }), /rollback/);
  assert.equal(awaiting(102).length, 1);
  add('1', []);
  assert.equal(awaiting(102).length, 0);
  assert.equal(repository.hasSuccessfulPairReceipt({ source: 'Y', sourcePid: '1' }), true);
  const query = `SELECT detail_json FROM crawl_task_event WHERE kind='pair'
    AND json_extract(detail_json,'$.source')=? AND json_extract(detail_json,'$.sourcePid')=? ORDER BY id DESC LIMIT 1`;
  assert.match(db.prepare('EXPLAIN QUERY PLAN ' + query).get('Y', '1').detail, /SEARCH .*INDEX/);
});
