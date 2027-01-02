import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { rankOf } from '../../../src/server/platform/port-arbitration.js';

test('cover tier ranks below download and above background, jumping ahead of queued catalog crawl requests', async () => {
  assert.ok(rankOf('download') >= 0 && rankOf('cover') > rankOf('download'), 'cover must rank below download');
  assert.ok(rankOf('background') > rankOf('cover'), 'cover must rank above background');
  assert.ok(rankOf('identity') > rankOf('background'), 'identity must still rank below background');

  let clock = 10000;
  const pool = createPortPool({ now: () => clock, candidates: () => [7911] });
  pool.setExitMapping(7911, '1.2.3.4');
  pool.setQualification(7911, {
    listener: true,
    cookieAccountUid: 'u1',
    cookies: 'PHPSESSID=test',
    resourceAccess: true,
    exitHealth: true,
    isolation: true,
    cooldownClear: true,
  });

  // Occupy the single ajax slot so subsequent requests queue up together.
  const first = await pool.acquire({ kind: 'ajax', category: 'catalog', tier: 'background', accountUid: 'u1', batchCount: 0 }).wait;

  const order = [];
  const bgWait = pool.acquire({ kind: 'ajax', category: 'catalog', tier: 'background', accountUid: 'u1', batchCount: 0 }).wait.then((g) => {
    order.push('background');
    return g;
  });
  const coverWait = pool.acquire({ kind: 'ajax', category: 'detail', tier: 'cover', accountUid: 'u1', batchCount: 0 }).wait.then((g) => {
    order.push('cover');
    return g;
  });
  const previewWait = pool.acquire({ kind: 'ajax', category: 'detail', tier: 'preview', accountUid: 'u1', batchCount: 0 }).wait.then((g) => {
    order.push('preview');
    return g;
  });

  clock += 2000;
  first.release({ ok: true });
  const g1 = await previewWait;
  clock += 2000;
  g1.release({ ok: true });
  const g2 = await coverWait;
  clock += 2000;
  g2.release({ ok: true });
  const g3 = await bgWait;
  g3.release({ ok: true });

  assert.deepEqual(order, ['preview', 'cover', 'background']);
});
