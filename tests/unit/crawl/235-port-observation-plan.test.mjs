import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from './_crawl-fixture.js';

test('219/235/239 端口历史按口聚合，当前轮缺失节点或验证失败不能借用旧成功', (t) => {
  const { db, repository } = setupCrawl(t);
  const add = (port, ts, collectionId, nodeRef, verified, extra = {}) =>
    repository.appendPortObservation({
      port, ts, kind: 'exit-check', outcome: 'ok', nodeRef, verified,
      exitIp: '192.0.2.1', detail: { collectionId, ...extra },
    });
  add(7912, 30, 'current', 'b', true);
  add(7911, 50, 'current', 'a', true);
  add(7911, 20, 'current', null, false, { conflictWith: 7912 });
  const last = add(7911, 10, 'other', 'c', true);
  const prepare = db.prepare.bind(db);
  const correlated = [];
  const historyScans = [];
  t.mock.method(db, 'prepare', sql => {
    const statement = prepare(sql);
    const plan = prepare('EXPLAIN QUERY PLAN ' + sql).all();
    correlated.push(...plan.filter(row => row.detail.includes('CORRELATED')));
    historyScans.push(...plan.filter(row => row.detail === 'SCAN port_observation'));
    return statement;
  });
  assert.equal(repository.latestObservationPerPort().get(7911).id, last);
  assert.deepEqual([...repository.latestNodeRefPerPort()], [[7911, 'c'], [7912, 'b']]);
  const current = repository.latestNodeRefPerPort({ since: 15, collectionId: 'current' });
  assert.deepEqual([...current], [[7912, 'b']]);
  assert.deepEqual(repository.latestVerifiedExitPerPort('current').map(r => r.port), [7912]);
  assert.deepEqual(repository.latestConflictPerPort('current').map(r => r.port), [7911]);
  assert.deepEqual(correlated, []);
  repository.listPortObservations({ since: 15, collectionId: 'current', limit: null });
  assert.deepEqual(historyScans, []);
});
