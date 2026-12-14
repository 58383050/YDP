import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { FULL } from '../../unit/platform/port-pool-helpers.js';
import { createTestEngine, setupCrawl } from '../../unit/crawl/_crawl-fixture.js';

for (const width of [1, 2, 4, 5]) test(`221 ${width} qualified accounts share a catalog concurrently in PID order`, async context => {
  const pool = createPortPool();
  const eligible = [7911, 7915, 7912, 7913, 7916].slice(0, width);
  const ports = [...eligible, 7914];
  const rows = ports.map(port => ({ account_uid: String(port) }));
  for (const port of ports) {
    pool.setQualification(port, { ...FULL, cookieAccountUid: String(port), cookies: `fixture-${port}`, isolation: port !== 7914 });
  }
  const auth = createAuthorization({
    db: { prepare: () => ({ all: () => rows }) },
    login: { cookiesFor: (_, uid) => `fixture-${uid}` }, ports: { hasQualifiedPort: pool.hasQualifiedPort },
  });
  const active = new Set();
  const seen = [];
  let peak = 0;
  const client = {
    origin: 'https://example.invalid',
    fetchProfileAll: async target => ({ ok: target === 'artist', illustIds: [8, 3, '8', 2, 5, 7] }),
    async fetchIllustPages(id, { egress, cookies }) {
      seen.push([id, egress.port, cookies]);
      active.add(egress.port);
      peak = Math.max(peak, active.size);
      await turn();
      if (id === 8) await turn();
      active.delete(egress.port);
      return { ok: true, pages: [] };
    },
    async fetchIllust(id, { egress, cookies }) {
      const [, port, token] = seen.find(([pid]) => pid === id);
      return { ok: port === egress.port && cookies === token, illust: {} };
    },
  };
  const fetcher = createRecordFetcher({ clients: site => site === 'P' ? client : null, pool });
  const crawl = setupCrawl(context);
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  let records;
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'P', accountUid: 'artist' }],
    authorization: auth.readyPixivAuthorization,
    async fetchRecords(...args) {
      records = await fetcher.fetchAccountRecords(...args);
      return records;
    },
  });
  await engine.executeTask(task);
  assert.equal(peak, width);
  assert.deepEqual(new Set(seen.map(([, port]) => port)), new Set(eligible));
  assert.equal(seen.length, 5);
  assert.ok(seen.every(([, port, cookies]) => cookies === `fixture-${port}`));
  assert.deepEqual(records.map(record => record.sourcePid), ['8', '3', '2', '5', '7']);
  assert.ok(records.every(record => record.basicDetail));
  seen.length = 0;
  await fetcher.fetchIllustRecords('P', 'artist', [1, 2], '7911');
  assert.deepEqual(seen.map(([, port]) => port), [7911, 7911]);
});

test('221 a cooled account takes no further PIDs and does not retry the limited PID', async () => {
  const pool = createPortPool();
  for (const port of [7911, 7912]) pool.setQualification(port, { ...FULL, cookieAccountUid: String(port) });
  const calls = [];
  const client = {
    origin: 'https://example.invalid',
    async fetchIllustPages(id, { egress }) {
      calls.push([id, egress.port]);
      if (id === 1) return { ok: false, outcome: 'http_429', retryAfter: '60' };
      await turn();
      return { ok: true, pages: [] };
    },
  };
  const fetcher = createRecordFetcher({ clients: site => site === 'P' ? client : null, pool });
  const rows = await fetcher.fetchIllustRecords('P', 'artist', [1, 2, 3, 4], '7911', ['7911', '7912']);
  assert.deepEqual(calls, [[1, 7911], [2, 7912], [3, 7912], [4, 7912]]);
  assert.equal(rows[0].pagesPending, true);
});

test('221 newly qualified port joins a live batch and loss of all ports leaves remaining pages pending', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'a' });
  const calls = [];
  const client = {
    origin: 'https://example.invalid',
    async fetchIllustPages(id, { egress }) {
      calls.push([id, egress.port]);
      await turn();
      if (id === 1) pool.setQualification(7912, { ...FULL, cookieAccountUid: 'b' });
      if (id === 2) {
        pool.setQualification(7911, {});
        pool.setQualification(7912, {});
      }
      return { ok: true, pages: [] };
    },
  };
  const fetcher = createRecordFetcher({ clients: site => site === 'P' ? client : null, pool });
  const rows = await fetcher.fetchIllustRecords('P', 'artist', [1, 2, 3, 4, 5], 'a', ['a', 'b']);
  assert.deepEqual(calls, [[1, 7911], [2, 7911], [3, 7912]]);
  assert.deepEqual(rows.map(row => row.pages), [[], [], [], null, null]);
  assert.ok(rows.slice(3).every(row => row.pagesPending));
});

test('221 catalog skips a cooling first account and reports no eligible port when all are cooling', async () => {
  const pool = createPortPool();
  const calls = [];
  const client = {
    async fetchProfileAll(target, { egress }) {
      calls.push([target, egress.port]);
      return { ok: true, illustIds: [] };
    },
  };
  const fetcher = createRecordFetcher({ clients: () => client, pool });
  const crawl = () => fetcher.fetchAccountRecords('P', 'artist', 'a', { detailAccountUids: ['a', 'b'] });
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'a' });
  pool.setQualification(7912, { ...FULL, cookieAccountUid: 'b' });
  const cool = accountUid => pool.run({ kind: 'ajax', category: 'detail', tier: 'background', accountUid, batchCount: 1 },
    async () => ({ ok: false, outcome: 'http_429', retryAfter: '60' }));
  await cool('a');
  await crawl();
  await cool('b');
  await assert.rejects(crawl(), { outcome: 'no_eligible_port', listReached: false });
  assert.deepEqual(calls, [['artist', 7912]]);
});
