import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createNodeCooldown } from '../../../src/server/platform/node-cooldown.js';
import { createNodeFailover } from '../../../src/server/platform/node-failover.js';
import { createPixivPreference } from '../../../src/server/platform/pixiv-node-probe.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { nodeAlias } from '../../../src/server/platform/clash-node.js';
import { FULL, ajax } from '../../unit/platform/port-pool-helpers.js';

function fakeClock(start = 1_796_688_000_000) {
  let current = start;
  return {
    now: () => current,
    advance(ms) {
      current += ms;
    },
  };
}

function flushMicrotasks() {
  return new Promise((resolve) => setImmediate(resolve));
}

function createFailoverHarness(t, {
  nodes = [
    { name: 'GCP Tokyo A', ip: '8.8.8.2', delay: 20 },
    { name: 'GCP Tokyo B', ip: '8.8.8.3', delay: 35 },
    { name: 'Seoul Fast', ip: '8.8.8.4', delay: 15 },
    { name: 'Other Fast', ip: '8.8.8.5', delay: 10 },
  ],
  fixedIp = '8.8.8.1',
  initialSelection = { 7911: 'Evoxt 首尔', 7912: 'GCP Tokyo A', 7913: 'GCP Tokyo B' },
  candidates = [7911, 7912, 7913],
  probeOverride,
} = {}) {
  const db = openDatabase(':memory:');
  migrate(db);
  const stop = new AbortController();
  const clock = fakeClock();
  const cooldown = createNodeCooldown({ now: clock.now });
  const samples = new Map();
  const targetUrl = 'https://www.pixiv.net/favicon.ico';
  const echoUrl = 'https://echo.invalid/ip';

  const nodeByName = new Map([
    ['Evoxt 首尔', { name: 'Evoxt 首尔', ip: fixedIp, delay: 25 }],
    ...nodes.map((n) => [n.name, n]),
  ]);
  const allNames = nodes.map((n) => n.name);
  const groups = new Map(candidates.map((port) => [
    port,
    port === 7911
      ? { type: 'Selector', now: initialSelection[7911] ?? 'Evoxt 首尔', all: [initialSelection[7911] ?? 'Evoxt 首尔'] }
      : { type: 'Selector', now: initialSelection[port] ?? allNames[0], all: [...allNames] },
  ]));
  const selectWrites = [];
  const retiredAgents = [];
  const switchedEvents = [];
  const waitEvents = [];
  const recoveredEvents = [];

  const controller = {
    groups: async () => structuredClone(groups),
    select: async (port, name) => {
      selectWrites.push([port, name]);
      groups.get(port).now = name;
    },
  };

  // Seed recentMeasurements cache with full ranked node samples (as populated at startup).
  samples.set(targetUrl, {
    names: new Set(allNames),
    until: clock.now() + 30 * 60_000,
    result: Promise.resolve(nodes.map((n) => ({ ...n }))),
  });

  const probe = async (url, options) => {
    const port = options.egress.port;
    const nodeName = groups.get(port)?.now;
    const info = nodeByName.get(nodeName);
    if (probeOverride) {
      const custom = await probeOverride({ url, port, nodeName, info, options });
      if (custom !== undefined) return custom;
    }
    if (url === echoUrl) {
      return info ? { ok: true, status: 200, headers: {}, body: info.ip } : { ok: false, errorKind: 'connection', status: 0, body: '' };
    }
    return { ok: true, status: 200, headers: {}, body: 'ok' };
  };

  const readNode = async (port) => {
    const nowName = groups.get(port)?.now;
    return nowName ? nodeAlias(nowName) : null;
  };

  const rateLimitPromises = [];
  let failover;
  const pool = createPortPool({
    now: clock.now,
    candidates: () => candidates,
    onRateLimited(event) {
      rateLimitPromises.push(failover.handleRateLimit(event));
    },
  });

  const preferNodes = createPixivPreference('https://www.pixiv.net', {
    cooldown,
    samples,
    runtimeOf: async () => ({ controller }),
    runKernel: async () => nodes.map((n) => ({ ...n })),
  });

  const repository = createCrawlRepository(db);
  const observer = createPortObserver({
    repository,
    pool,
    candidates,
    clock: clock.now,
    echoUrl,
    readNode,
    preferNodes,
    probe,
  });

  failover = createNodeFailover({
    scope: 'P',
    targetUrl,
    echoUrl,
    cooldown,
    samples,
    runtimeOf: async () => ({ controller }),
    runKernel: async () => nodes.map((n) => ({ ...n })),
    probe,
    readNode,
    pool,
    fixedPorts: () => [7911],
    retireAgent: (port) => retiredAgents.push(port),
    now: clock.now,
    signal: stop.signal,
    onSwitched(info) {
      switchedEvents.push(info);
      observer.record({
        port: info.port,
        kind: 'exit-check',
        outcome: 'ok',
        exitIp: info.toIp,
        verified: 1,
        nodeRef: info.nodeRef,
      });
    },
    onCooldownWait(info) {
      waitEvents.push(info);
    },
    onNodeRecovered(info) {
      recoveredEvents.push(info);
    },
  });

  // Register initial exits and qualify all ports with distinct accounts.
  for (const port of candidates) {
    const ip = nodeByName.get(groups.get(port).now).ip;
    pool.setExitMapping(port, ip);
    pool.setQualification(port, { ...FULL, cookieAccountUid: `acct-${port}`, cookies: `sid=${port}` });
  }

  t.after(() => {
    failover.dispose();
    cooldown.dispose();
    stop.abort();
    db.close();
  });

  return {
    db, stop, clock, cooldown, samples, groups, selectWrites, retiredAgents,
    switchedEvents, waitEvents, recoveredEvents, controller, pool, observer,
    failover, preferNodes, rateLimitPromises,
  };
}

test('Rule 1 + GM-196: runtime 429 on 7912 advances along priority list to next fastest unoccupied node without breaking port cooldown', async (t) => {
  const fx = createFailoverHarness(t);

  // 7911=Evoxt(8.8.8.1), 7912=GCP Tokyo A(8.8.8.2), 7913=GCP Tokyo B(8.8.8.3).
  // Next unoccupied fastest node in priority order is Tier 1 Seoul Fast (8.8.8.4) — NOT occupied GCP Tokyo B, NOT fixed 8.8.8.1!
  const result = await fx.pool.run(ajax({ accountUid: 'acct-7912' }), async () => ({
    ok: false,
    outcome: 'http_429',
    retryAfter: '60',
  }));

  // GM-196 anti-risk-control: failed request is NOT replayed on another port, port cooldown stays intact.
  assert.equal(result.ok, false);
  assert.equal(result.outcome, 'http_429');
  assert.deepEqual(result.tried, [7912], 'must not immediately replay 429 on another port');
  assert.equal(fx.pool.cooldownRemaining(7912), 60_000, 'port-pool cooldown must remain intact');
  assert.equal(fx.pool.cooldownRemaining(7913), 0, 'unrelated account on 7913 unaffected');

  // Wait for async failover triggered by 429.
  assert.equal(fx.rateLimitPromises.length, 1);
  const outcome = await fx.rateLimitPromises[0];

  assert.equal(outcome.switched, true);
  assert.equal(outcome.fromNode, 'GCP Tokyo A');
  assert.equal(outcome.toNode, 'Seoul Fast', 'must advance to next unoccupied fastest priority node');
  assert.equal(outcome.toIp, '8.8.8.4');
  assert.equal(fx.groups.get(7912).now, 'Seoul Fast');
  assert.equal(fx.groups.get(7913).now, 'GCP Tokyo B', 'healthy port 7913 untouched');
  assert.equal(fx.groups.get(7911).now, 'Evoxt 首尔', 'fixed port 7911 untouched');
  assert.equal(fx.pool.exitOwner('8.8.8.4'), 7912, 'pool exit mapping updated to new IP');
  assert.equal(fx.pool.exitOwner('8.8.8.2'), null, 'old 429 IP released');
  assert.equal(fx.pool.cooldownRemaining(7912), 60_000, 'node switch must NOT clear or shorten port cooldown');
  assert.equal(fx.cooldown.isCooling({ scope: 'P', name: 'GCP Tokyo A', ip: '8.8.8.2' }), true);
  assert.ok(fx.retiredAgents.includes(7912), 'old keep-alive proxy agent retired');
  assert.deepEqual(fx.pool.switchPort({ port: 7912, outcome: 'http_429', tried: [7912] }), {
    allowed: false,
    reason: 'rate_limit_cooldown_gm196',
  });
});

test('Rule 2 + Rule 3: cooling nodes cannot be selected; all-cooling waits without writes; expiry auto re-adds node and wakes waiters', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fx = createFailoverHarness(t, {
    nodes: [
      { name: 'GCP Tokyo A', ip: '8.8.8.2', delay: 20 },
      { name: 'GCP Tokyo B', ip: '8.8.8.3', delay: 30 },
    ],
    initialSelection: { 7911: 'Evoxt 首尔', 7912: 'GCP Tokyo A' },
    candidates: [7911, 7912],
  });

  // 1st 429 on 7912 (GCP Tokyo A, 30s) -> advances to GCP Tokyo B.
  const r1 = await fx.failover.handleRateLimit({ port: 7912, exitKey: '8.8.8.2', retryAfter: '30' });
  assert.equal(r1.switched, true);
  assert.equal(r1.toNode, 'GCP Tokyo B');
  assert.equal(fx.groups.get(7912).now, 'GCP Tokyo B');

  // 2nd 429 on 7912 (GCP Tokyo B, 60s) -> ALL candidate nodes are now cooling!
  const writesBeforeAllCooling = fx.selectWrites.length;
  const r2 = await fx.failover.handleRateLimit({ port: 7912, exitKey: '8.8.8.3', retryAfter: '60' });
  assert.equal(r2.switched, false);
  assert.equal(r2.reason, 'all_nodes_cooling');
  assert.equal(r2.waitMs, 30_000, 'waitMs matches earliest node cooldown expiry (GCP Tokyo A)');
  assert.equal(fx.selectWrites.length, writesBeforeAllCooling, 'must NOT select any cooling node');
  assert.equal(fx.waitEvents.length, 1);

  // Just before 30s: still cooling, still not selectable, no premature wake.
  fx.clock.advance(29_999);
  t.mock.timers.tick(29_999);
  await flushMicrotasks();
  assert.equal(fx.cooldown.isCooling({ scope: 'P', name: 'GCP Tokyo A' }), true);
  assert.equal(fx.recoveredEvents.length, 0);

  // At 30s: GCP Tokyo A cooldown expires -> automatically re-added to selectable nodes and wakes waiting port!
  fx.clock.advance(1);
  t.mock.timers.tick(1);
  await flushMicrotasks();
  assert.equal(fx.cooldown.isCooling({ scope: 'P', name: 'GCP Tokyo A' }), false);
  assert.equal(fx.cooldown.isCooling({ scope: 'P', name: 'GCP Tokyo B' }), true);
  assert.equal(fx.recoveredEvents.length, 1, 'expiry wakes waiting port without polling');
  assert.deepEqual(fx.recoveredEvents[0].ports, [7912]);

  // Now failover / preferNodes can automatically pick recovered GCP Tokyo A again!
  const r3 = await fx.failover.handleRateLimit({ port: 7912, exitKey: '8.8.8.3', retryAfter: '60' });
  assert.equal(r3.switched, true);
  assert.equal(r3.toNode, 'GCP Tokyo A');
  assert.equal(fx.groups.get(7912).now, 'GCP Tokyo A');
});

test('Anti-risk-control: fixed port 7911 never auto-switches on 429 and enters cooldown wait', async (t) => {
  const fx = createFailoverHarness(t);

  const result = await fx.pool.run(ajax({ accountUid: 'acct-7911' }), async () => ({
    ok: false,
    outcome: 'http_429',
    retryAfter: '45',
  }));
  assert.deepEqual(result.tried, [7911]);
  const outcome = await fx.rateLimitPromises[0];
  assert.equal(outcome.switched, false);
  assert.equal(outcome.reason, 'fixed_node_cooling_wait');
  assert.equal(outcome.waitMs, 45_000);
  assert.deepEqual(fx.selectWrites, [], 'must never call controller.select on fixed port 7911');
  assert.equal(fx.groups.get(7911).now, 'Evoxt 首尔');
  assert.equal(fx.cooldown.isCooling({ scope: 'P', name: 'Evoxt 首尔', ip: '8.8.8.1' }), true);
});

test('Anti-risk-control: non-429 errors (401/403/404/requires_login/500) do not trigger 429 cooldown or node failover', async (t) => {
  const fx = createFailoverHarness(t);
  for (const outcome of ['http_401', 'http_403', 'http_404', 'requires_login', 'http_500']) {
    // Re-qualify after requires_login disqualifies the port, and advance past 1600ms Ajax pacing.
    fx.clock.advance(2000);
    fx.pool.setQualification(7912, { ...FULL, cookieAccountUid: 'acct-7912', cookies: 'sid=7912' });
    await fx.pool.run(ajax({ accountUid: 'acct-7912' }), async () => ({ ok: false, outcome }));
  }
  assert.equal(fx.rateLimitPromises.length, 0);
  assert.deepEqual(fx.selectWrites, []);
  assert.equal(fx.cooldown.isCooling({ scope: 'P', name: 'GCP Tokyo A', ip: '8.8.8.2' }), false);
  assert.equal(fx.groups.get(7912).now, 'GCP Tokyo A');
});

test('Anti-risk-control: candidate verification 429 marks candidate cooling too and advances; concurrent 429s single-flight', async (t) => {
  const fx = createFailoverHarness(t, {
    nodes: [
      { name: 'GCP Tokyo A', ip: '8.8.8.2', delay: 10 },
      { name: 'GCP Tokyo B', ip: '8.8.8.3', delay: 20 },
      { name: 'Seoul Fast', ip: '8.8.8.4', delay: 30 },
    ],
    initialSelection: { 7911: 'Evoxt 首尔', 7912: 'GCP Tokyo A' },
    candidates: [7911, 7912],
    probeOverride: async ({ nodeName }) => {
      if (nodeName === 'GCP Tokyo B') {
        return { ok: false, status: 429, headers: { retryAfter: '120' }, body: '' };
      }
      return undefined;
    },
  });

  // Fire 3 concurrent 429s on 7912 with different Retry-After values (30s, 90s, 10s).
  const [a, b, c] = await Promise.all([
    fx.failover.handleRateLimit({ port: 7912, exitKey: '8.8.8.2', retryAfter: '30' }),
    fx.failover.handleRateLimit({ port: 7912, exitKey: '8.8.8.2', retryAfter: '90' }),
    fx.failover.handleRateLimit({ port: 7912, exitKey: '8.8.8.2', retryAfter: '10' }),
  ]);

  assert.equal(a.switched, true);
  assert.equal(a.toNode, 'Seoul Fast', 'GCP Tokyo B hit 429 during verify -> rolled back and advanced to Seoul Fast');
  assert.deepEqual(b, a, 'concurrent 429 coalesced into single-flight switch');
  assert.deepEqual(c, a, 'concurrent 429 coalesced into single-flight switch');
  assert.equal(fx.groups.get(7912).now, 'Seoul Fast');
  // Longest Retry-After (90s) preserved for GCP Tokyo A; GCP Tokyo B also marked cooling (120s).
  assert.equal(fx.cooldown.remainingMs({ scope: 'P', ip: '8.8.8.2' }), 90_000);
  assert.equal(fx.cooldown.remainingMs({ scope: 'P', name: 'GCP Tokyo B' }), 120_000);
});

test('Anti-risk-control: external manual Clash selection is never overwritten and abort cancels cleanly', async (t) => {
  const fx = createFailoverHarness(t, {
    nodes: [
      { name: 'GCP Tokyo A', ip: '8.8.8.2', delay: 10 },
      { name: 'GCP Tokyo B', ip: '8.8.8.3', delay: 20 },
      { name: 'Manual Node', ip: '8.8.8.9', delay: 99 },
    ],
    initialSelection: { 7911: 'Evoxt 首尔', 7912: 'GCP Tokyo A' },
    candidates: [7911, 7912],
  });

  // Simulate user manually switching PX-7912 to 'Manual Node' right after initial groups() read.
  const origGroups = fx.controller.groups;
  let reads = 0;
  fx.controller.groups = async () => {
    reads += 1;
    if (reads >= 3) fx.groups.get(7912).now = 'Manual Node';
    return origGroups();
  };

  const r = await fx.failover.handleRateLimit({ port: 7912, exitKey: '8.8.8.2', retryAfter: '60' });
  assert.equal(r.switched, false);
  assert.equal(fx.groups.get(7912).now, 'Manual Node', 'external manual selection must not be overwritten');
  assert.deepEqual(fx.selectWrites, [], 'must not write over manual selection');

  // Abort cancels further failover immediately.
  fx.stop.abort();
  const afterAbort = await fx.failover.handleRateLimit({ port: 7912, exitKey: '8.8.8.9', retryAfter: '60' });
  assert.equal(afterAbort.switched, false);
  assert.equal(afterAbort.reason, 'aborted');
});

test('Site-ports multi-port 429: skips cooling port, waits when all ports cooling, auto re-admits after expiry, and reports node cooldown', async (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());

  const cooldown = createNodeCooldown({ now: () => Date.now() });
  t.after(() => cooldown.dispose());

  const ports = createSitePorts({
    db,
    pool: createPortPool(),
    wake() {},
    launch: async ({ ready }) => {
      ready('9.9.9.2');
    },
    onRateLimited: ({ source, exitKey, retryAfter, retryAfterMs, cooldownUntil }) => {
      if (exitKey) cooldown.markCooling({ scope: source, ip: exitKey, retryAfter, retryAfterMs, cooldownUntil });
    },
  });

  // Y has default port 8377 + dynamic port 18051 (exit IP 9.9.9.2).
  ports.add({ source: 'Y', port: 18051 });
  assert.equal(ports.capacity('Y'), 2);

  // First request hits 429 (10s) on first granted port; next request immediately advances to the other port.
  const firstUsed = [];
  const res1 = await ports.run('Y', async (route) => {
    firstUsed.push(route.port);
    return { ok: false, outcome: 'http_429', status: 429, retryAfter: '10' };
  });
  assert.equal(res1.outcome, 'http_429');
  assert.equal(res1.retryAfterMs, 10_000);
  const cooledPort = firstUsed[0];
  const backupPort = cooledPort === 8377 ? 18051 : 8377;

  const secondPort = await ports.run('Y', async (route) => route.port);
  assert.equal(secondPort, backupPort, 'must route to non-cooling backup port');

  // Now cool the backup port too (20s) after Y's 800ms pacing interval -> BOTH ports cooling.
  t.mock.timers.tick(1_000);
  await ports.run('Y', async () => ({ ok: false, outcome: 'http_429', status: 429, retryAfter: '20' }));
  assert.equal(cooldown.isCooling({ scope: 'Y', ip: '9.9.9.2' }), true, 'dynamic port 429 recorded in nodeCooldown');

  let resumedPort = null;
  const waitingJob = ports.run('Y', async (route) => {
    resumedPort = route.port;
    return { ok: true, port: route.port };
  });
  t.mock.timers.tick(8_999);
  await flushMicrotasks();
  assert.equal(resumedPort, null, 'must remain waiting while all ports are cooling');

  t.mock.timers.tick(1);
  const resumed = await waitingJob;
  assert.equal(resumed.port, cooledPort, 'cooled port automatically re-admitted when cooldown expires');
});

