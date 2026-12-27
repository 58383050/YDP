import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import http from 'node:http';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createPortQualifier } from '../../../src/server/platform/port-qualification.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createAuthorization } from '../../../src/server/platform/authorization.js';

function flushMicrotasks() {
  return new Promise((resolve) => setImmediate(resolve));
}

async function advanceTimers(timers, ms) {
  timers.tick(ms);
  for (let i = 0; i < 6; i += 1) await flushMicrotasks();
}

async function createListenerStub(t) {
  const server = http.createServer((_req, res) => res.end('ok'));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const listenPort = server.address().port;
  const origConnect = net.connect;
  t.mock.method(net, 'connect', (options, ...args) => (
    options?.host === '127.0.0.1' && options.port >= 7911 && options.port <= 7918
      ? origConnect({ ...options, port: listenPort }, ...args)
      : origConnect(options, ...args)
  ));
}

function setupHarness(t, { candidates, credentials, probe, verifySession, preferNodes }) {
  const db = openDatabase(':memory:');
  migrate(db);
  const stop = new AbortController();
  t.after(() => {
    stop.abort();
    db.close();
  });
  const repository = createCrawlRepository(db);
  const pool = createPortPool({ candidates: () => candidates });
  const observer = createPortObserver({
    repository,
    pool,
    candidates,
    echoUrl: 'http://echo.invalid/ip',
    readNode: async (port) => `node-${port}`,
    isolationAccountUid: (port) => credentials(port)?.accountUid ?? null,
    preferNodes,
    probe,
  });
  const qualifier = createPortQualifier({
    pool,
    observeExit: observer.observeExits,
    verifySession,
  });
  const auth = createAuthorization({
    candidates: () => candidates,
    login: { portCredentials: credentials },
    ports: qualifier,
  });
  return { db, stop, repository, pool, observer, qualifier, auth };
}

test('239 startup exit-check network_error on fixed port 7911 recovers via short-term fast retry without waiting 10m', async (t) => {
  await createListenerStub(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const probeCalls = [];
  const verifyCalls = [];
  let preferCalls = 0;
  let fail7911 = true;

  const { stop, pool, observer, auth } = setupHarness(t, {
    candidates: [7911, 7912],
    credentials: (port) => ({ accountUid: `acct-${port}`, cookies: `sid=${port}` }),
    preferNodes: async () => {
      preferCalls += 1;
      return new Map();
    },
    probe: async (_url, { egress }) => {
      probeCalls.push(egress.port);
      if (egress.port === 7911 && fail7911) {
        return { ok: false, errorKind: 'connection', status: 0, body: '' };
      }
      return { ok: true, status: 200, body: egress.port === 7911 ? '136.0.5.187' : '57.180.175.16' };
    },
    verifySession: async ({ egress }) => {
      verifyCalls.push(egress.port);
      return { ok: true };
    },
  });

  let wakes = 0;
  await auth.prepareStartupPorts(observer.observeExits, stop.signal, () => { wakes += 1; });

  assert.equal(pool.hasQualifiedPort('acct-7912'), true, '7912 qualified on startup');
  assert.equal(pool.hasQualifiedPort('acct-7911'), false, '7911 failed startup exit-check');
  assert.equal(observer.portsView().pixiv.find((p) => p.port === 7911).status, 'pending');
  assert.equal(preferCalls, 1);
  assert.equal(wakes, 1);

  const probeCountBeforeRetry = probeCalls.length;
  const verifyCount7912Before = verifyCalls.filter((p) => p === 7912).length;
  fail7911 = false;

  // Short-term fast retry (<= 30s) must recover 7911 without waiting 600_000ms.
  await advanceTimers(t.mock.timers, 30_000);

  assert.equal(pool.hasQualifiedPort('acct-7911'), true, '7911 recovered via fast retry');
  assert.equal(observer.portsView().pixiv.find((p) => p.port === 7911).exit?.ip, '136.0.5.187');
  assert.notEqual(observer.portsView().pixiv.find((p) => p.port === 7911).status, 'pending');
  assert.equal(preferCalls, 1, 'fast retry must not rerun full preferNodes ranking');
  assert.deepEqual(probeCalls.slice(probeCountBeforeRetry), [7911], 'fast retry only probes failed port');
  assert.equal(verifyCalls.filter((p) => p === 7912).length, verifyCount7912Before, 'healthy 7912 untouched');
  assert.equal(wakes, 2, 'recovery notifies scheduler waiters');

  // Once recovered, no more probes occur before the normal 10-minute steady-state cycle.
  const probesAfterRecovery = probeCalls.length;
  await advanceTimers(t.mock.timers, 500_000);
  assert.equal(probeCalls.length, probesAfterRecovery, 'no polling after recovery');
});

test('239 fast retry is bounded (finite attempts), skips Pixiv verify while exit-check fails, and keeps 10m steady cadence', async (t) => {
  await createListenerStub(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const probeCalls = [];
  const verifyCalls = [];
  let attempts7911 = 0;

  const { stop, pool, observer, auth } = setupHarness(t, {
    candidates: [7911, 7912, 7913],
    credentials: (port) => ({ accountUid: `acct-${port}`, cookies: `sid=${port}` }),
    probe: async (_url, { egress }) => {
      probeCalls.push(egress.port);
      if (egress.port === 7912) return { ok: true, status: 200, body: '8.8.8.2' };
      if (egress.port === 7911) {
        attempts7911 += 1;
        // Fail startup (1) + 1st fast retry (2); succeed on 2nd fast retry (3).
        if (attempts7911 <= 2) return { ok: false, errorKind: 'timeout', status: 0, body: '' };
        return { ok: true, status: 200, body: '8.8.8.1' };
      }
      // 7913 stays permanently unreachable.
      return { ok: false, errorKind: 'connection', status: 0, body: '' };
    },
    verifySession: async ({ egress }) => {
      verifyCalls.push(egress.port);
      return { ok: true };
    },
  });

  await auth.prepareStartupPorts(observer.observeExits, stop.signal);
  assert.equal(pool.hasQualifiedPort('acct-7912'), true);
  assert.equal(pool.hasQualifiedPort('acct-7911'), false);
  assert.equal(pool.hasQualifiedPort('acct-7913'), false);

  const startupVerify7911 = verifyCalls.filter((p) => p === 7911).length;
  const startupVerify7913 = verifyCalls.filter((p) => p === 7913).length;

  // 1st fast retry at 15s: both 7911 & 7913 still fail exit-check -> must not waste verifySession calls.
  await advanceTimers(t.mock.timers, 15_000);
  assert.equal(pool.hasQualifiedPort('acct-7911'), false);
  assert.equal(verifyCalls.filter((p) => p === 7911).length, startupVerify7911, 'skip verifySession when exit-check still fails');
  assert.equal(verifyCalls.filter((p) => p === 7913).length, startupVerify7913, 'skip verifySession when exit-check still fails');

  // 2nd fast retry (+30s = 45s): 7911 recovers and qualifies; 7913 still fails.
  await advanceTimers(t.mock.timers, 30_000);
  assert.equal(pool.hasQualifiedPort('acct-7911'), true, '7911 recovered on 2nd fast retry');
  assert.equal(pool.hasQualifiedPort('acct-7913'), false);

  // 3rd (final) fast retry (+30s = 75s): 7913 fails final fast attempt and stops.
  await advanceTimers(t.mock.timers, 30_000);
  const probes7913AfterFastWindow = probeCalls.filter((p) => p === 7913).length;
  assert.equal(probes7913AfterFastWindow, 4, '1 startup + 3 bounded fast retries');

  // Remaining time until 600s: ZERO extra probes (no polling).
  await advanceTimers(t.mock.timers, 500_000);
  assert.equal(probeCalls.filter((p) => p === 7913).length, 4, 'stopped after bounded retries');

  // Crossing 600s triggers the steady-state 10-minute refresh once, and exhausted 7913 does not burst fast retries again.
  await advanceTimers(t.mock.timers, 30_000);
  const probes7913AfterSteady = probeCalls.filter((p) => p === 7913).length;
  assert.equal(probes7913AfterSteady, 5, 'steady-state 10m refresh still runs');
  await advanceTimers(t.mock.timers, 120_000);
  assert.equal(probeCalls.filter((p) => p === 7913).length, 5, 'persistently dead port stays on 10m cadence');
});

test('239 candidate ports also fast-retry alongside fixed port without disrupting healthy ports', async (t) => {
  await createListenerStub(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let transient = true;
  const probeCalls = [];

  const { stop, pool, observer, auth } = setupHarness(t, {
    candidates: [7911, 7912, 7914],
    credentials: (port) => ({ accountUid: `acct-${port}`, cookies: `sid=${port}` }),
    probe: async (_url, { egress }) => {
      probeCalls.push(egress.port);
      if ((egress.port === 7911 || egress.port === 7914) && transient) {
        return { ok: false, errorKind: 'read_failed', status: 0, body: '' };
      }
      return { ok: true, status: 200, body: `8.8.8.${egress.port - 7910}` };
    },
    verifySession: async () => ({ ok: true }),
  });

  await auth.prepareStartupPorts(observer.observeExits, stop.signal);
  assert.equal(pool.hasQualifiedPort('acct-7912'), true);
  assert.equal(pool.hasQualifiedPort('acct-7911'), false);
  assert.equal(pool.hasQualifiedPort('acct-7914'), false);

  const before = probeCalls.length;
  transient = false;
  await advanceTimers(t.mock.timers, 15_000);

  assert.deepEqual(probeCalls.slice(before).sort((a, b) => a - b), [7911, 7914]);
  assert.equal(pool.hasQualifiedPort('acct-7911'), true);
  assert.equal(pool.hasQualifiedPort('acct-7914'), true);
  assert.equal(pool.hasQualifiedPort('acct-7912'), true);
});

test('239 anti-risk-control: no fast retry for 429, IP conflict, unparseable echo, unbound port, or session 429', async (t) => {
  await createListenerStub(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const probeCalls = [];
  const verifyCalls = [];
  let fail7916Exit = true;

  const { stop, observer, auth } = setupHarness(t, {
    candidates: [7911, 7912, 7913, 7914, 7915, 7916],
    credentials: (port) => (port === 7915 ? null : { accountUid: `acct-${port}`, cookies: `sid=${port}` }),
    probe: async (_url, { egress }) => {
      probeCalls.push(egress.port);
      if (egress.port === 7911) return { ok: true, status: 200, body: '8.8.8.1' };
      if (egress.port === 7912) return { ok: true, status: 429, body: '' }; // echo 429
      if (egress.port === 7913) return { ok: true, status: 200, body: '8.8.8.1' }; // IP conflict with 7911
      if (egress.port === 7914) return { ok: true, status: 200, body: 'not-an-ip' }; // unparseable
      if (egress.port === 7915) return { ok: false, errorKind: 'connection', status: 0, body: '' }; // unbound
      // 7916 fails exit-check initially, then succeeds exit-check but hits Pixiv 429 in verifySession
      if (fail7916Exit) return { ok: false, errorKind: 'connection', status: 0, body: '' };
      return { ok: true, status: 200, body: '8.8.8.6' };
    },
    verifySession: async ({ egress }) => {
      verifyCalls.push(egress.port);
      if (egress.port === 7916) return { ok: false, reason: 'status_429' };
      return { ok: true };
    },
  });

  await auth.prepareStartupPorts(observer.observeExits, stop.signal);
  const afterStartup = probeCalls.length;
  const verify7916Startup = verifyCalls.filter((p) => p === 7916).length;
  fail7916Exit = false;

  // Even across the entire fast-retry window (120s), NONE of 7912/7913/7914/7915/7916 should be fast-retried
  // (7916 already returned status_429 during startup verifySession, so anti-risk-control must suppress fast retry).
  await advanceTimers(t.mock.timers, 120_000);
  assert.deepEqual(probeCalls.slice(afterStartup), [], 'no fast retries for 429, conflict, unparseable, unbound, or session-429 ports');
  assert.equal(verifyCalls.filter((p) => p === 7916).length, verify7916Startup);
});

test('239 mid-retry Pixiv 429 stops remaining fast retries immediately', async (t) => {
  await createListenerStub(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const probeCalls = [];
  const verifyCalls = [];
  let startupBlip = true;

  const { stop, pool, observer, auth } = setupHarness(t, {
    candidates: [7911, 7912],
    credentials: (port) => ({ accountUid: `acct-${port}`, cookies: `sid=${port}` }),
    probe: async (_url, { egress }) => {
      probeCalls.push(egress.port);
      if (egress.port === 7911 && startupBlip) return { ok: false, errorKind: 'connection', status: 0, body: '' };
      return { ok: true, status: 200, body: egress.port === 7911 ? '8.8.8.1' : '8.8.8.2' };
    },
    verifySession: async ({ egress }) => {
      verifyCalls.push(egress.port);
      if (egress.port === 7911) {
        return startupBlip ? { ok: false, reason: 'connection' } : { ok: false, reason: 'status_429' };
      }
      return { ok: true };
    },
  });

  await auth.prepareStartupPorts(observer.observeExits, stop.signal);
  assert.equal(pool.hasQualifiedPort('acct-7912'), true);
  assert.equal(pool.hasQualifiedPort('acct-7911'), false);

  startupBlip = false;
  // 1st fast retry at 15s recovers exit IP, then hits Pixiv 429 in verifySession -> must stop immediately.
  await advanceTimers(t.mock.timers, 15_000);
  const probesAfterFirstRetry = probeCalls.length;
  const verifiesAfterFirstRetry = verifyCalls.length;
  assert.equal(pool.hasQualifiedPort('acct-7911'), false);

  // Advancing past 45s and 75s must trigger zero further retries on 7911.
  await advanceTimers(t.mock.timers, 120_000);
  assert.equal(probeCalls.length, probesAfterFirstRetry, 'no further exit probes after 429');
  assert.equal(verifyCalls.length, verifiesAfterFirstRetry, 'no further Pixiv verify after 429');
});

test('239 abort cancels fast retry and manual qualifyPixivPorts clears pending retry', async (t) => {
  await createListenerStub(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });

  // Subcase A: abort stops pending fast retry
  {
    const probeCalls = [];
    const { stop, observer, auth } = setupHarness(t, {
      candidates: [7911, 7912],
      credentials: (port) => ({ accountUid: `acct-${port}`, cookies: `sid=${port}` }),
      probe: async (_url, { egress }) => {
        probeCalls.push(egress.port);
        if (egress.port === 7911) return { ok: false, errorKind: 'connection', status: 0, body: '' };
        return { ok: true, status: 200, body: '8.8.8.2' };
      },
      verifySession: async () => ({ ok: true }),
    });
    await auth.prepareStartupPorts(observer.observeExits, stop.signal);
    const beforeAbort = probeCalls.length;
    stop.abort();
    await advanceTimers(t.mock.timers, 120_000);
    assert.equal(probeCalls.length, beforeAbort, 'aborted signal fires zero fast retries');
  }

  // Subcase B: manual qualifyPixivPorts(7911) recovers port before fast-retry tick -> timer must not re-probe or pause it
  {
    const probeCalls = [];
    let fail7911 = true;
    const { stop, pool, observer, auth } = setupHarness(t, {
      candidates: [7911, 7912],
      credentials: (port) => ({ accountUid: `acct-${port}`, cookies: `sid=${port}` }),
      probe: async (_url, { egress }) => {
        probeCalls.push(egress.port);
        if (egress.port === 7911 && fail7911) return { ok: false, errorKind: 'connection', status: 0, body: '' };
        return { ok: true, status: 200, body: egress.port === 7911 ? '8.8.8.1' : '8.8.8.2' };
      },
      verifySession: async () => ({ ok: true }),
    });
    await auth.prepareStartupPorts(observer.observeExits, stop.signal);
    assert.equal(pool.hasQualifiedPort('acct-7911'), false);

    fail7911 = false;
    await auth.qualifyPixivPorts(7911);
    assert.equal(pool.hasQualifiedPort('acct-7911'), true, 'manual rebind qualified 7911');
    const afterManual = probeCalls.length;

    await advanceTimers(t.mock.timers, 90_000);
    assert.equal(probeCalls.length, afterManual, 'already-qualified port must not be re-probed by fast-retry timer');
    assert.equal(pool.hasQualifiedPort('acct-7911'), true);
  }
});
