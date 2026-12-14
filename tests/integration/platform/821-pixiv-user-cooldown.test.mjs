import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { listenFree } from '../_listen.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { FULL, ajax } from '../../unit/platform/port-pool-helpers.js';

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
  assert.equal(pool.cooldownRemaining(7912), 0);
});
