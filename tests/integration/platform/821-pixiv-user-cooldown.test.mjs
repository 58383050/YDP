import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { listenFree } from '../_listen.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { FULL, ajax } from '../../unit/platform/port-pool-helpers.js';

test('747 queued cover leaves the pool when the last qualified port disappears', async () => {
  const pool = createPortPool();
  pool.setQualification(7916, FULL);
  const task = { kind: 'image', category: 'cover', tier: 'background', accountUid: 'u1', batchCount: 0 };
  const grants = await Promise.all(Array.from({ length: 3 }, () => pool.acquire(task).wait));
  const queued = pool.acquire(task, { usePortIdentity: true });
  pool.setQualification(7916, {});
  const outcome = await Promise.race([queued.wait.catch(error => error.code), new Promise(setImmediate)]);
  assert.equal(outcome, 'no_eligible_port');
  for (const grant of grants) grant.release();
});

test('821 Pixiv 429 without Retry-After cools the assigned port before another grant', async () => {
  const pool = createPortPool({ now: () => 0 });
  pool.setQualification(7916, FULL);
  pool.setQualification(7917, FULL);
  pool.setQualification(7918, { ...FULL, cookieAccountUid: 'another' });
  const result = await pool.run(ajax(), async () => ({ ok: false, outcome: 'http_429' }));
  assert.deepEqual(result.tried, [7916]);
  assert.equal(pool.cooldownRemaining(7916), 60000);
  assert.equal(pool.cooldownRemaining(7917), 60000);
  assert.equal(pool.cooldownRemaining(7918), 0);
});

test('821 user lookup preserves Retry-After and does not replay a 429 on another port', async context => {
  const proxy = createServer((_request, response) => {
    response.writeHead(429, { 'retry-after': '9' }).end('{}');
  });
  const port = await listenFree(proxy);
  context.after(() => { proxy.closeAllConnections(); proxy.close(); });
  const client = createPixivClient({ origin: 'http://www.pixiv.net' });
  const pool = createPortPool({ now: () => 0 });
  for (const candidate of [7911, 7912]) pool.setQualification(candidate, FULL);
  const result = await pool.run(ajax(), () => client.fetchUser('42', { egress: { kind: 'port', port } }));
  assert.deepEqual(result.tried, [7911]);
  assert.deepEqual([result.outcome, result.result.retryAfter, result.result.user], ['http_429', '9', null]);
  assert.equal(pool.cooldownRemaining(7911), 9000);
  assert.equal(pool.cooldownRemaining(7912), 9000);
});
