import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';

test('239 启动先优选，正式口出口漂移回滚，缺组实测出口，单口复查不重排', async t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  migrate(db);
  const candidates = [7911, 7912, 7913, 7914];
  const pool = createPortPool({ candidates: () => candidates });
  const calls = [];
  const observer = createPortObserver({
    pool, candidates, repository: createCrawlRepository(db),
    readNode: async port => 'node-' + port,
    probe: async (_, { egress }) => ({ ok: true, status: 200, body: '8.8.8.' + (egress.port - 7910) }),
    preferNodes: async ({ reservedIp }) => {
      calls.push(reservedIp);
      return new Map([
        [7912, { ip: '8.8.8.2' }],
        [7913, { ip: '9.9.9.9', rollback: async () => calls.push('rollback') }],
      ]);
    },
  });
  const results = await observer.observeExits();
  assert.deepEqual(results.map(r => r.registered), [true, true, false, true]);
  assert.equal(pool.exitOwner('8.8.8.3'), null);
  assert.equal(pool.exitOwner('8.8.8.4'), 7914);
  await observer.observeExits(7912);
  assert.deepEqual(calls, ['8.8.8.1', 'rollback']);
});
