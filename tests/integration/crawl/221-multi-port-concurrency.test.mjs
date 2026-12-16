import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createRunner } from '../../../src/server/download/runner.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { ajax, fakeClock, FULL } from '../../unit/platform/port-pool-helpers.js';
import { createTestEngine, setupCrawl, yRecord } from '../../unit/crawl/_crawl-fixture.js';

function timedPool(context) {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 100000 });
  return createPortPool();
}

async function advanceAjax(context, count = 1) {
  for (let step = 0; step < count; step++) {
    await turn();
    await turn();
    context.mock.timers.tick(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS);
  }
  await turn();
}

for (const [batchCount, retryAfter, expectedMs, next = batchCount] of [
  [0, null, 1600, 1],
  [1, null, 1600],
  [100, null, 1600, 101],
  [101, null, 1600, 100],
  [101, null, 1600],
  [101, '1', 1600],
  [101, '2', 2000],
  [1, '2', 2000],
]) {
  test(`221 P catalog to detail waits ${expectedMs}ms for batch=${batchCount}->${next} Retry-After=${retryAfter}`, async context => {
    const clock = fakeClock();
    context.mock.timers.enable({ apis: ['setTimeout'] });
    const pool = createPortPool({ now: clock.now });
    pool.setQualification(7911, FULL);
    const initial = clock.now();
    const first = await pool.acquire(ajax({ batchCount })).wait;
    first.release(retryAfter ? { outcome: 'http_429', retryAfter } : { ok: true });
    const starts = [];
    const pending = pool.acquire(ajax({ category: 'detail', batchCount: next })).wait.then(grant => {
      starts.push(clock.now() - initial);
      grant.release({ ok: true });
    });
    const advance = async ms => {
      clock.advance(ms);
      context.mock.timers.tick(ms);
      await turn();
    };
    await turn();
    assert.deepEqual(starts, []);
    await advance(expectedMs - 1);
    assert.deepEqual(starts, []);
    await advance(1);
    assert.deepEqual(starts, [expectedMs]);
    await pending;
  });
}

test('221 a queued catalog settles when its last authorized port loses qualification', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, FULL);
  const slots = await Promise.all(Array.from({ length: LIMITS.AJAX_CONCURRENCY_PER_PORT }, () => pool.acquire(ajax()).wait));
  const fetcher = createRecordFetcher({ pool, clients: () => assert.fail('no authorization') });
  const pending = fetcher.fetchAccountRecords('P', 'artist', 'u1').catch(error => error);
  pool.setQualification(7911, {});
  try {
    const outcome = await Promise.race([pending, turn().then(() => ({}))]);
    assert.equal(outcome.outcome, 'no_eligible_port');
    assert.equal(outcome.listReached, false);
  } finally {
    for (const grant of slots) grant.release();
  }
});

test('221 independent small catalogs use all eight ports before queueing more detail work', async context => {
  const pool = timedPool(context);
  const ports = LIMITS.PORT_CANDIDATES;
  const accounts = ports.map(String);
  const held = Promise.withResolvers();
  const calls = [];
  for (const port of ports) pool.setQualification(port, { ...FULL, cookieAccountUid: String(port), cookies: `own-${port}` });
  const client = {
    origin: 'https://example.invalid',
    async fetchIllustPages(id, { egress, cookies }) {
      calls.push([egress.port, cookies]);
      await held.promise;
      return { ok: true, pages: [] };
    },
  };
  const fetcher = createRecordFetcher({ clients: site => site === 'P' ? client : null, pool });
  const jobs = Array.from({ length: ports.length * LIMITS.AJAX_CONCURRENCY_PER_PORT }, (_, index) =>
    fetcher.fetchIllustRecords('P', String(index), [index + 1], accounts[0], accounts));
  try {
    await turn();
    assert.equal(calls.length, ports.length);
    await advanceAjax(context, 2);
    assert.deepEqual(ports.map(port => calls.filter(([value]) => value === port).length),
      ports.map(() => LIMITS.AJAX_CONCURRENCY_PER_PORT));
    assert.ok(calls.every(([port, cookies]) => cookies === `own-${port}`));
  } finally {
    held.resolve();
    await Promise.all(jobs);
  }
});

test('221 ordinary P details fill each qualified port before any response', async context => {
  const pool = timedPool(context);
  const ports = [7911, 7912];
  const width = LIMITS.AJAX_CONCURRENCY_PER_PORT;
  const held = Promise.withResolvers();
  const calls = [];
  for (const port of ports) {
    pool.setQualification(port, { ...FULL, cookieAccountUid: String(port), cookies: `fixture-${port}` });
  }
  const client = {
    origin: 'https://example.invalid',
    async fetchIllustPages(id, { egress, cookies }) {
      calls.push({ id, port: egress.port, cookies });
      await held.promise;
      return { ok: true, pages: [] };
    },
  };
  const fetcher = createRecordFetcher({ clients: site => site === 'P' ? client : null, pool });
  const ids = Array.from({ length: ports.length * width + 1 }, (_, index) => index + 1);
  const pending = fetcher.fetchIllustRecords('P', 'artist', ids, '7911', ports.map(String));
  try {
    await turn();
    assert.equal(calls.length, ports.length);
    await advanceAjax(context, 2);
    assert.deepEqual(ports.map(port => calls.filter(call => call.port === port).length), ports.map(() => width));
  } finally {
    held.resolve();
    await advanceAjax(context);
    await pending;
  }
  assert.ok(calls.every(call => call.cookies === `fixture-${call.port}`));
  assert.deepEqual(calls.map(call => call.id).sort((left, right) => left - right), ids);
});

for (const mixed of [false, true]) test(`221 full history fills Y P D across artists, mixed tiers=${mixed}`, async context => {
  const crawl = setupCrawl(context, { isSelected: id => !mixed || id === 1 });
  const roundId = crawl.rounds.ensureStartupRound().id;
  const sites = ['Y', 'P', 'D'];
  const held = Promise.withResolvers();
  const started = [];
  for (const artistId of [1, 2]) crawl.scheduler.ensureTask({ roundId, artistId, scope: 'full_history' });
  const engine = createTestEngine(crawl, {
    accountsOf: artistId => sites.map(platform => ({ platform, accountUid: String(artistId) })),
    async fetchRecords(site, uid) {
      started.push(site + uid);
      await held.promise;
      return [];
    },
  });
  const pending = engine.runTasks();
  try {
    for (let attempt = 0; attempt < 10 && started.length < 6; attempt++) await turn();
    assert.deepEqual([...started].sort(), ['D1', 'D2', 'P1', 'P2', 'Y1', 'Y2']);
  } finally {
    held.resolve();
    await pending;
  }
});

test('221 distinct artists can fetch covers while another artist is pairing on the same site', async context => {
  const crawl = setupCrawl(context);
  const roundId = crawl.rounds.ensureStartupRound().id;
  const held = Promise.withResolvers();
  const calls = [];
  for (const artistId of [1, 2, 3]) crawl.scheduler.ensureTask({ roundId, artistId, scope: 'full_history' });
  const reads = context.mock.method(crawl.repository, 'listPairReceiptsAwaitingCover');
  let ready;
  const engine = createTestEngine(crawl, {
    accountsOf: artistId => [{ platform: 'Y', accountUid: String(artistId) }],
    fetchRecords: async (site, uid) => [yRecord(uid), yRecord(uid + '0')],
    pairs: {
      async cover(ref) {
        calls.push(ref.sourcePid);
        await held.promise;
        return { ok: true };
      },
      similarity: async () => ({ ok: true }),
    },
  });
  const run = engine.runTasks();
  try {
    for (let attempt = 0; attempt < 10 && calls.length < 3; attempt++) await turn();
    assert.deepEqual([...calls], ['1', '2', '3']);
    ready = engine.onCoverReady({ workId: 99 });
  } finally {
    held.resolve();
    await Promise.all([run, ready]);
  }
  assert.equal(reads.mock.callCount(), 1);
  assert.equal(crawl.repository.listLatestPairReceipts().length, 6);
});

test('221 P original downloads occupy all qualified image slots and refill on release', async () => {
  const pool = createPortPool();
  const ports = LIMITS.PORT_CANDIDATES;
  const pending = Array.from({ length: LIMITS.THEORETICAL_SLOT_CAP + 1 }, (_, index) => ({
    id: index + 1, source: 'p', url: 'https://i.pximg.net/image.jpg',
  }));
  for (const port of ports) pool.setQualification(port, { ...FULL, cookieAccountUid: String(port) });
  const calls = [];
  const held = Promise.withResolvers();
  const first = Promise.withResolvers();
  const transfer = createHttpTransfer({ pool, async get(url, { egress }) {
    calls.push(egress.port);
    await (calls.length === 1 ? first : held).promise;
    return { ok: false, status: 404 };
  } });
  const runner = createRunner({
    repo: {
      resumeUnfinished() {}, nextPending: accept => pending.find(accept),
      markRunning: () => pending.shift(), getTask: () => null,
    },
    transfer, clock: Date.now,
  });
  runner.start();
  try {
    await turn();
    assert.deepEqual(ports.map(port => calls.filter(value => value === port).length),
      ports.map(() => LIMITS.IMAGE_SLOTS_PER_PORT));
    first.resolve();
    await turn();
    assert.equal(calls.length, LIMITS.THEORETICAL_SLOT_CAP + 1);
    assert.equal(calls.at(-1), calls[0]);
  } finally {
    first.resolve();
    held.resolve();
    await turn();
  }
});

for (const width of [1, 2, 4, 5]) test(`221 ${width} qualified accounts share a catalog concurrently in PID order`, async context => {
  const pool = timedPool(context);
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
  const execution = engine.executeTask(task);
  await advanceAjax(context, 12);
  await execution;
  assert.ok(peak >= Math.max(1, width - 1) && peak <= width);
  assert.deepEqual(new Set(seen.map(([, port]) => port)), new Set(eligible));
  assert.equal(seen.length, 5);
  assert.ok(seen.every(([, port, cookies]) => cookies === `fixture-${port}`));
  assert.deepEqual(records.map(record => record.sourcePid), ['8', '3', '2', '5', '7']);
  assert.ok(records.every(record => record.basicDetail));
  seen.length = 0;
  const pinned = fetcher.fetchIllustRecords('P', 'artist', [1, 2], '7911');
  await advanceAjax(context, 4);
  await pinned;
  assert.deepEqual(seen.map(([, port]) => port), [7911, 7911]);
});

test('221 a cooled account takes no further PIDs and does not retry the limited PID', async context => {
  const pool = timedPool(context);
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
  const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const pending = fetcher.fetchIllustRecords('P', 'artist', ids, '7911', ['7911', '7912']);
  await advanceAjax(context, 8);
  const rows = await pending;
  assert.deepEqual(calls.map(([id]) => id), ids);
  assert.deepEqual(calls.filter(([, port]) => port === 7911), [[1, 7911]]);
  assert.equal(pool.detailPorts({ accountUid: '7911', capacity: false }).length, 0);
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
  const ids = Array.from({ length: 10 }, (_, index) => index + 1);
  const rows = await fetcher.fetchIllustRecords('P', 'artist', ids, 'a', ['a', 'b']);
  assert.deepEqual(calls, [[1, 7911], [2, 7912]]);
  assert.deepEqual(rows.map(row => row.pages), [[], [], null, null, null, null, null, null, null, null]);
  assert.ok(rows.slice(2).every(row => row.pagesPending));
});

test('221 D supplemental lookups share bounded capacity with D catalogs', async () => {
  const held = Promise.withResolvers();
  const calls = [];
  const client = { async fetchPosts({ tags }) {
    calls.push(tags);
    await held.promise;
    return { ok: true, works: [] };
  } };
  const fetcher = createRecordFetcher({ clients: () => client });
  const jobs = [fetcher.fetchAccountRecords('D', 'tag'), ...[1, 2, 3].map(id => fetcher.findDanbooru(id))];
  try {
    await turn();
    assert.deepEqual(calls, ['tag', 'pixiv:1', 'pixiv:2']);
  } finally {
    held.resolve();
    await Promise.all(jobs);
  }
  assert.equal(calls.length, 4);
});

test('221 scheduled P covers use each granted port credential and refill the first free port', async context => {
  const pool = timedPool(context);
  const ports = [7911, 7912];
  for (const port of ports) pool.setQualification(port, { ...FULL, cookieAccountUid: String(port), cookies: `own-${port}` });
  const held = Promise.withResolvers();
  const releaseSecond = Promise.withResolvers();
  const calls = [];
  const generator = createCoverGenerator({
    pool, cache: { has: () => false, read: () => null }, priority: { pick: () => 'P' },
    session: () => ({ accountUid: '7911', cookies: 'own-7911' }),
    factsOf: workId => ({ workId, artistId: 1, versions: [{ source: 'P', sourcePid: String(workId), status: 'ok' }] }),
    clients: () => ({ async fetchIllustPages(id, { cookies, egress }) {
      calls.push([egress.port, cookies]);
      await (calls.length === 4 ? releaseSecond : held).promise;
      return { ok: false, outcome: 'http_404' };
    } }),
  });
  generator.schedule({ visible: Array.from({ length: 7 }, (_, index) => ({ workId: index + 1 })) });
  try {
    await turn();
    assert.deepEqual(ports.map(port => calls.filter(([value]) => value === port).length), [1, 1]);
    await advanceAjax(context, 3);
    assert.deepEqual(ports.map(port => calls.filter(([value]) => value === port).length), [3, 3]);
    releaseSecond.resolve();
    await turn();
    assert.equal(calls.length, 7);
    assert.deepEqual(calls[6], [7912, 'own-7912']);
    assert.ok(calls.every(([port, cookies]) => cookies === `own-${port}`));
  } finally {
    releaseSecond.resolve();
    held.resolve();
    await turn();
  }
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
