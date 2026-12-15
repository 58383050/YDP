import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';

test('221 zero ports leave P queued across wakes and release mixed tasks to Y', async context => {
  const crawl = setupCrawl(context);
  let ports = 0;
  const calls = [];
  const engine = createTestEngine(crawl, {
    pixivCapacity: () => ports,
    accountsOf: id => (id === 1 ? ['P'] : ['P','Y']).map(platform => ({ platform, accountUid: String(id) })),
    fetchRecords: async site => { calls.push(site); return []; },
  });
  const roundId = crawl.rounds.ensureStartupRound().id;
  for (const artistId of [1,2]) crawl.scheduler.ensureTask({ roundId, artistId, scope: 'incremental' });
  await engine.runTasks();
  await engine.runTasks();
  assert.deepEqual(calls, ['Y']);
  assert.equal(crawl.repository.listTasksByStatus(['queued']).length, 2);
  ports = 1;
  await engine.runTasks();
  assert.deepEqual(calls, ['Y','P','P']);
  assert.equal(crawl.repository.listTasksByStatus(['done']).length, 2);
});

test('221 qualification logs failed checks without credentials', async () => {
  const log = [];
  const auth = createAuthorization({ journal: { append: event => log.push(event) },
    login: { portCredentials: () => ({ cookies: 'secret', accountUid: 'private' }) },
    ports: { qualifyPort: async () => ({ qualified: false, failedItems: ['isolation'], probe: 'timeout' }) } });
  await auth.qualifyPixivPorts(7911);
  assert.deepEqual(log, [{ type: 'port_qualification_failed', port: 7911, failedItems: ['isolation'], probe: 'timeout' }]);
});

test('239 failed fixed echo still observes existing selector without switching', async context => {
  const { repository } = setupCrawl(context);
  const observer = createPortObserver({ repository, candidates: [7911,7912], pool: createPortPool(),
    readNode: async port => String(port), preferNodes: async () => new Map(),
    probe: async (_, { egress }) => egress.port === 7911 ? { ok: false, errorKind: 'timeout' }
      : { ok: true, status: 200, body: '8.8.8.8' } });
  assert.deepEqual((await observer.observeExits()).map(row => row.registered), [false,true]);
});
