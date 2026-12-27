import test from 'node:test';
import assert from 'node:assert/strict';
import { createNodeCooldown } from '../../../src/server/platform/node-cooldown.js';
import { preferPixivNodes } from '../../../src/server/platform/pixiv-node-ranking.js';
import { createPixivPreference, measure, measureActiveNodes, scanPixivPool } from '../../../src/server/platform/pixiv-node-probe.js';
import { createSiteLauncher } from '../../../src/server/platform/site-node.js';

function fakeClock(start = 1_796_688_000_000) {
  let current = start;
  return {
    now: () => current,
    advance(ms) {
      current += ms;
    },
  };
}

function rankingFixture(names, samples, initialNow = 'idle') {
  const groups = new Map([[7912, { now: initialNow, all: names, type: 'Selector' }]]);
  const writes = [];
  const controller = {
    groups: async () => structuredClone(groups),
    select: async (port, name) => {
      writes.push([port, name]);
      groups.get(port).now = name;
    },
  };
  return {
    groups,
    writes,
    controller,
    scan: async () => samples,
  };
}

test('429 cooldown registry: monotonic non-shortening, IP-alias blocking, scope isolation, and auto expiry', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const clock = fakeClock();
  const cooldown = createNodeCooldown({ now: clock.now });
  const expiredEvents = [];
  const unsubscribe = cooldown.onExpire((event) => expiredEvents.push(event));
  t.after(() => {
    unsubscribe();
    cooldown.dispose();
  });

  // Mark GCP Tokyo A (IP 8.8.8.1) cooling for 60s in scope P.
  const first = cooldown.markCooling({ scope: 'P', name: 'GCP Tokyo A', ip: '8.8.8.1', retryAfter: '60' });
  assert.equal(first.remainingMs, 60_000);
  assert.equal(cooldown.isCooling({ scope: 'P', name: 'GCP Tokyo A' }), true);
  assert.equal(cooldown.isCooling({ scope: 'P', name: 'GCP Tokyo Alias', ip: '8.8.8.1' }), true, 'same exit IP is also cooling');
  assert.equal(cooldown.isCooling({ scope: 'D', name: 'GCP Tokyo A', ip: '8.8.8.1' }), false, 'other site scope is isolated');

  // Shorter Retry-After must NEVER shorten an active cooldown.
  clock.advance(10_000);
  const shorter = cooldown.markCooling({ scope: 'P', name: 'GCP Tokyo A', ip: '8.8.8.1', retryAfter: '5' });
  assert.equal(shorter.remainingMs, 50_000);
  assert.equal(cooldown.remainingMs({ scope: 'P', name: 'GCP Tokyo A' }), 50_000);

  // Just before expiry: still cooling.
  clock.advance(49_999);
  t.mock.timers.tick(59_999);
  assert.equal(cooldown.isCooling({ scope: 'P', name: 'GCP Tokyo A' }), true);
  assert.equal(cooldown.isCooling({ scope: 'P', ip: '8.8.8.1' }), true);
  assert.equal(expiredEvents.length, 0);

  // At expiry: automatically removed from cooling and expiry listener wakes once.
  clock.advance(1);
  t.mock.timers.tick(1);
  assert.equal(cooldown.isCooling({ scope: 'P', name: 'GCP Tokyo A' }), false);
  assert.equal(cooldown.isCooling({ scope: 'P', ip: '8.8.8.1' }), false);
  assert.equal(cooldown.nextExpiry({ scope: 'P' }), null);
  assert.equal(expiredEvents.length, 1);
  assert.equal(expiredEvents[0].scopes.has('P'), true);
});

test('429 ranking: advances along priority list (GCP Tokyo > Seoul > fastest other), blocks cooling, re-admits after expiry', async () => {
  const clock = fakeClock();
  const cooldown = createNodeCooldown({ now: clock.now });
  const names = ['Other Fast', 'Seoul Fast', 'GCP Tokyo B', 'GCP Tokyo A', 'GCP Tokyo A Mirror'];
  const samples = [
    { name: 'GCP Tokyo A', ip: '8.8.8.1', delay: 20 },
    { name: 'GCP Tokyo A Mirror', ip: '8.8.8.1', delay: 25 },
    { name: 'GCP Tokyo B', ip: '8.8.8.2', delay: 40 },
    { name: 'Seoul Fast', ip: '8.8.8.3', delay: 15 },
    { name: 'Other Fast', ip: '8.8.8.4', delay: 5 },
  ];
  const isCooling = (node) => cooldown.isCooling({ scope: 'P', name: node.name, ip: node.ip });

  // Baseline: picks #1 GCP Tokyo A.
  {
    const fx = rankingFixture(names, samples);
    const plan = await preferPixivNodes({ controller: fx.controller, reservedIp: '1.1.1.1', scan: fx.scan, targets: [7912], isCooling });
    assert.equal(plan.get(7912)?.name, 'GCP Tokyo A');
    assert.equal(plan.get(7912)?.ip, '8.8.8.1');
  }

  // Rule 1 & 2: GCP Tokyo A hits 429 -> skips GCP Tokyo A AND same-IP mirror -> advances to GCP Tokyo B.
  cooldown.markCooling({ scope: 'P', name: 'GCP Tokyo A', ip: '8.8.8.1', retryAfterMs: 60_000 });
  {
    const fx = rankingFixture(names, samples, 'GCP Tokyo A');
    const plan = await preferPixivNodes({ controller: fx.controller, reservedIp: '1.1.1.1', scan: fx.scan, targets: [7912], isCooling });
    assert.equal(plan.get(7912)?.name, 'GCP Tokyo B');
    assert.equal(plan.get(7912)?.ip, '8.8.8.2');
  }

  // GCP Tokyo B also hits 429 -> advances to Tier 1 Seoul Fast.
  cooldown.markCooling({ scope: 'P', name: 'GCP Tokyo B', ip: '8.8.8.2', retryAfterMs: 90_000 });
  {
    const fx = rankingFixture(names, samples, 'GCP Tokyo B');
    const plan = await preferPixivNodes({ controller: fx.controller, reservedIp: '1.1.1.1', scan: fx.scan, targets: [7912], isCooling });
    assert.equal(plan.get(7912)?.name, 'Seoul Fast');
    assert.equal(plan.get(7912)?.ip, '8.8.8.3');
  }

  // Seoul Fast also hits 429 -> advances to Tier 2 Other Fast.
  cooldown.markCooling({ scope: 'P', name: 'Seoul Fast', ip: '8.8.8.3', retryAfterMs: 90_000 });
  {
    const fx = rankingFixture(names, samples, 'Seoul Fast');
    const plan = await preferPixivNodes({ controller: fx.controller, reservedIp: '1.1.1.1', scan: fx.scan, targets: [7912], isCooling });
    assert.equal(plan.get(7912)?.name, 'Other Fast');
    assert.equal(plan.get(7912)?.ip, '8.8.8.4');
  }

  // Rule 2: ALL nodes cooling -> NO node selectable (plan empty, zero Clash writes).
  cooldown.markCooling({ scope: 'P', name: 'Other Fast', ip: '8.8.8.4', retryAfterMs: 90_000 });
  {
    const fx = rankingFixture(names, samples, 'Other Fast');
    const plan = await preferPixivNodes({ controller: fx.controller, reservedIp: '1.1.1.1', scan: fx.scan, targets: [7912], isCooling });
    assert.equal(plan.size, 0, 'must not select any cooling node when all nodes are cooling');
    assert.deepEqual(fx.writes, [], 'must not write Clash selector when all nodes are cooling');
  }

  // Rule 3: After 60s, GCP Tokyo A cooldown expires -> automatically re-added and selected as #1.
  clock.advance(60_000);
  {
    const fx = rankingFixture(names, samples, 'Other Fast');
    const plan = await preferPixivNodes({ controller: fx.controller, reservedIp: '1.1.1.1', scan: fx.scan, targets: [7912], isCooling });
    assert.equal(plan.get(7912)?.name, 'GCP Tokyo A');
    assert.equal(plan.get(7912)?.ip, '8.8.8.1');
  }
});

test('429 probe anti-risk-control: measure records 429 cooldown and scan/active probing skips cooling nodes', async () => {
  const clock = fakeClock();
  const cooldown = createNodeCooldown({ now: clock.now });
  const isCooling = (node) => cooldown.isCooling({ scope: 'P', name: node.name, ip: node.ip });
  const onRateLimited = (info) => cooldown.markCooling({ scope: 'P', ...info });

  // measure() hitting 429 on targetUrl marks the node cooling with Retry-After.
  const measured = await measure('GCP Tokyo A', 7912, {
    targetUrl: 'https://www.pixiv.net/favicon.ico',
    echoUrl: 'https://echo.invalid',
    probe: async () => ({ ok: false, status: 429, headers: { retryAfter: '45' }, body: '' }),
    onRateLimited,
  });
  assert.equal(measured, null);
  assert.equal(cooldown.isCooling({ scope: 'P', name: 'GCP Tokyo A' }), true);
  assert.equal(cooldown.remainingMs({ scope: 'P', name: 'GCP Tokyo A' }), 45_000);

  // scanPixivPool must NOT send probe traffic to already-cooling GCP Tokyo A.
  const probedInScan = [];
  const selected = new Map();
  const controller = {
    async select(port, name) {
      selected.set(port, name);
    },
    async groups() {
      return new Map([...selected].map(([port, now]) => [port, { now }]));
    },
  };
  const scanResults = await scanPixivPool(['GCP Tokyo A', 'GCP Tokyo B'], {
    controller,
    lanes: [{ port: 7912, listener: 41001 }],
    echoUrl: 'https://echo.invalid',
    targetUrl: 'https://www.pixiv.net/favicon.ico',
    isCooling,
    onRateLimited,
    probe: async (url) => {
      const name = selected.get(7912);
      probedInScan.push(name);
      return { ok: true, status: 200, headers: {}, body: url === 'https://echo.invalid' ? '8.8.8.2' : 'ok' };
    },
  });
  assert.deepEqual(scanResults.map((s) => s.name), ['GCP Tokyo B']);
  assert.equal(probedInScan.includes('GCP Tokyo A'), false, 'must not probe cooling node in scanPixivPool');

  // measureActiveNodes must also skip already-cooling active node.
  const probedActive = [];
  const activeInitial = new Map([[7912, { now: 'GCP Tokyo A' }], [7913, { now: 'GCP Tokyo B' }]]);
  const activeResults = await measureActiveNodes(activeInitial, {
    controller: { groups: async () => activeInitial },
    echoUrl: 'https://echo.invalid',
    targetUrl: 'https://www.pixiv.net/favicon.ico',
    isCooling,
    onRateLimited,
    probe: async (url, { egress }) => {
      probedActive.push(egress.port);
      return { ok: true, status: 200, headers: {}, body: url === 'https://echo.invalid' ? '8.8.8.2' : 'ok' };
    },
  });
  assert.deepEqual(activeResults.map((s) => s.name), ['GCP Tokyo B']);
  assert.equal(probedActive.includes(7912), false, 'must not probe cooling active node');
});

test('429 createPixivPreference & createSiteLauncher honor shared cooldown with per-site scope isolation', async () => {
  const clock = fakeClock();
  const cooldown = createNodeCooldown({ now: clock.now });
  cooldown.markCooling({ scope: 'P', name: 'GCP Tokyo A', ip: '8.8.8.1', retryAfterMs: 30_000 });

  // Pixiv preference must skip cooling GCP Tokyo A and select GCP Tokyo B.
  const groups = new Map([[7912, { now: 'GCP Tokyo A', type: 'Selector', all: ['GCP Tokyo A', 'GCP Tokyo B'] }]]);
  const controller = {
    groups: async () => structuredClone(groups),
    select: async (port, name) => { groups.get(port).now = name; },
  };
  const prefer = createPixivPreference('https://www.pixiv.net', {
    cooldown,
    runtimeOf: async () => ({ controller }),
    runKernel: async (_runtime, run) => {
      let now = 'GCP Tokyo B';
      return run(
        {
          groups: async () => new Map([[7912, { now }]]),
          select: async (_port, name) => { now = name; },
        },
        [{ port: 7912, listener: 41012 }],
      );
    },
  });
  const plan = await prefer({
    reservedIp: '1.1.1.1',
    echoUrl: 'https://echo.invalid',
    probe: async (url) => ({ ok: true, status: 200, headers: {}, body: url === 'https://echo.invalid' ? '8.8.8.2' : 'ok' }),
    verify: async () => true,
  });
  assert.equal(plan.get(7912)?.name, 'GCP Tokyo B');
  assert.equal(groups.get(7912).now, 'GCP Tokyo B');

  // Dynamic site launcher for Danbooru ('D') is NOT blocked by Pixiv ('P') cooldown.
  let selectedForD = null;
  const launch = createSiteLauncher({
    cooldown,
    origin: (source) => `https://${source}.example`,
    echoUrl: 'https://echo.invalid',
    runtimeOf: async () => ({}),
    async kernel(_runtime, run, { port }) {
      let now = 'GCP Tokyo A';
      return run(
        {
          groups: async () => new Map([[port, { type: 'Selector', all: ['GCP Tokyo A', 'GCP Tokyo B'], now }]]),
          select: async (_target, name) => { now = name; },
        },
        [],
        Promise.withResolvers().promise,
      );
    },
    async scan() {
      return [
        { name: 'GCP Tokyo A', ip: '8.8.8.1', delay: 10 },
        { name: 'GCP Tokyo B', ip: '8.8.8.2', delay: 50 },
      ];
    },
    probe: async () => ({ ok: true, status: 200, headers: {}, body: '8.8.8.1' }),
  });
  const stop = new AbortController();
  await launch({
    source: 'D',
    port: 18055,
    signal: stop.signal,
    occupied: () => false,
    reserved: () => [],
    ready(ip) {
      selectedForD = ip;
      stop.abort();
      return true;
    },
  });
  assert.equal(selectedForD, '8.8.8.1', 'Pixiv 429 cooldown must not block Danbooru node selection');
});
