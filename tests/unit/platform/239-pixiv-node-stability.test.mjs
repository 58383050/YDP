import test from 'node:test';
import assert from 'node:assert/strict';
import { MIN_DELAY_IMPROVEMENT_MS, preferPixivNodes, shouldKeepCurrentNode } from '../../../src/server/platform/pixiv-node-ranking.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createSiteLauncher } from '../../../src/server/platform/site-node.js';

function makeController(initial) {
  const groups = new Map(initial.map(([port, g]) => [port, { ...g, all: [...g.all] }]));
  const writes = [];
  return {
    groups,
    writes,
    controller: {
      groups: async () => structuredClone(groups),
      select: async (port, name) => {
        writes.push([port, name]);
        groups.get(port).now = name;
      },
    },
  };
}

test('239 same-tier improvement <= 100ms keeps current node and skips beforeAssign', async () => {
  const names = ['us-a', 'us-b', 'us-c'];
  const { controller, writes } = makeController([
    [7912, { now: 'us-a', all: names, type: 'Selector' }],
  ]);
  const paused = [];
  const plan = await preferPixivNodes({
    controller,
    reservedIp: '1.1.1.1',
    targets: [7912],
    beforeAssign: (port) => paused.push(port),
    scan: async () => [
      { name: 'us-a', ip: '2.2.2.2', delay: 180 },
      { name: 'us-b', ip: '3.3.3.3', delay: 95 }, // 85ms faster (<= 100ms) -> keep us-a
      { name: 'us-c', ip: '4.4.4.4', delay: 120 },
    ],
  });
  assert.equal(writes.length, 0);
  assert.equal(paused.length, 0);
  assert.equal(plan.get(7912)?.name, 'us-a');
  assert.equal(plan.get(7912)?.changed, false);
});

test('239 improvement > 100ms or higher tier switches only that port and calls beforeAssign(port)', async () => {
  const names = ['us-a', 'us-fast', 'us-keep', 'us-close'];
  const { controller, writes } = makeController([
    [7912, { now: 'us-keep', all: names, type: 'Selector' }],
    [7913, { now: 'us-a', all: names, type: 'Selector' }],
  ]);
  const paused = [];
  const plan = await preferPixivNodes({
    controller,
    reservedIp: '1.1.1.1',
    targets: [7912, 7913],
    beforeAssign: (port) => paused.push(port),
    scan: async () => [
      { name: 'us-keep', ip: '2.2.2.2', delay: 150 },
      { name: 'us-close', ip: '5.5.5.5', delay: 100 }, // only 50ms faster than us-keep
      { name: 'us-a', ip: '3.3.3.3', delay: 250 },
      { name: 'us-fast', ip: '4.4.4.4', delay: 80 }, // 170ms faster than us-a, 70ms faster than us-keep
    ],
  });
  assert.equal(plan.get(7912)?.name, 'us-keep');
  assert.equal(plan.get(7912)?.changed, false);
  assert.equal(plan.get(7913)?.name, 'us-fast');
  assert.equal(plan.get(7913)?.changed, true);
  assert.deepEqual(writes, [[7913, 'us-fast']]);
  assert.deepEqual(paused, [7913]);
});

test('239 observeExits keeps healthy unchanged ports active without clearing exit to null', async () => {
  const mappings = new Map([[7911, '1.1.1.1'], [7912, '2.2.2.2'], [7913, '3.3.3.3']]);
  const cleared = [];
  const pool = {
    setExitMapping(port, ip) {
      if (ip === null) cleared.push(port);
      if (ip === null) mappings.delete(port);
      else mappings.set(port, ip);
    },
    exitOwner(ip, exceptPort) {
      for (const [p, v] of mappings) if (p !== exceptPort && v === ip) return p;
      return null;
    },
    hasInFlight: () => false,
  };
  const { controller } = makeController([
    [7912, { now: 'us-2', all: ['us-2', 'us-2b', 'us-3', 'us-3fast'], type: 'Selector' }],
    [7913, { now: 'us-3', all: ['us-2', 'us-2b', 'us-3', 'us-3fast'], type: 'Selector' }],
  ]);
  const ipByNode = { 'us-2': '2.2.2.2', 'us-2b': '2.2.2.9', 'us-3': '3.3.3.3', 'us-3fast': '4.4.4.4' };
  const observer = createPortObserver({
    pool,
    echoUrl: 'http://echo.test',
    candidates: [7911, 7912, 7913],
    readNode: async (port) => (port === 7911 ? 'fixed-1' : (await controller.groups()).get(port).now),
    probe: async (_url, { egress }) => {
      if (egress.port === 7911) return { ok: true, status: 200, body: '1.1.1.1' };
      const now = (await controller.groups()).get(egress.port).now;
      return { ok: true, status: 200, body: ipByNode[now] };
    },
    preferNodes: async ({ reservedIp, targets, isCurrent, beforeAssign, verify }) => preferPixivNodes({
      controller,
      reservedIp,
      targets,
      isCurrent,
      beforeAssign,
      verify,
      scan: async () => [
        { name: 'us-2', ip: '2.2.2.2', delay: 140 },
        { name: 'us-2b', ip: '2.2.2.9', delay: 90 }, // only 50ms faster -> keep us-2
        { name: 'us-3', ip: '3.3.3.3', delay: 260 },
        { name: 'us-3fast', ip: '4.4.4.4', delay: 80 }, // 180ms faster -> switch 7913
      ],
    }),
  });

  await observer.observeExits();
  assert.ok(!cleared.includes(7911), `7911 should never be cleared, got cleared=${JSON.stringify(cleared)}`);
  assert.ok(!cleared.includes(7912), `7912 should never be cleared, got cleared=${JSON.stringify(cleared)}`);
  assert.deepEqual(cleared, [7913]);
  assert.equal(mappings.get(7911), '1.1.1.1');
  assert.equal(mappings.get(7912), '2.2.2.2');
  assert.equal(mappings.get(7913), '4.4.4.4');
});

test('239 unified 100ms switch debounce authority applies across all sites (occupied/site-node path) and boundary values', async () => {
  assert.equal(MIN_DELAY_IMPROVEMENT_MS, 100);
  assert.equal(shouldKeepCurrentNode({ name: 'us-a', delay: 200 }, { name: 'us-b', delay: 100 }), true);
  assert.equal(shouldKeepCurrentNode({ name: 'us-a', delay: 200 }, { name: 'us-b', delay: 99 }), false);
  assert.equal(shouldKeepCurrentNode({ name: 'us-a', delay: 200 }, { name: 'GCP 东京 01', delay: 190 }), false);

  // Non-Pixiv site (e.g. G / D / Y via site-node launcher) also respects 100ms debounce when current node is healthy.
  const names = ['sg-1', 'sg-2'];
  const { controller, writes } = makeController([
    [8000, { now: 'sg-1', all: names, type: 'Selector' }],
  ]);
  let readyIp = null;
  const ac = new AbortController();
  const launch = createSiteLauncher({
    origin: () => 'https://gelbooru.com',
    echoUrl: 'http://echo.test',
    runtimeOf: async () => ({ controller }),
    kernel: async (_runtime, fn) => fn(controller, [], new Promise(() => {})),
    scan: async () => [
      { name: 'sg-1', ip: '45.67.89.1', delay: 180 },
      { name: 'sg-2', ip: '45.67.89.2', delay: 80 }, // exactly 100ms improvement -> keep sg-1
    ],
    probe: async (url) => ({ ok: true, status: 200, headers: {}, body: url === 'http://echo.test' ? '45.67.89.1' : 'ok' }),
  });
  await launch({
    source: 'G',
    port: 8000,
    signal: ac.signal,
    occupied: () => false,
    reserved: () => [],
    ready(ip) {
      readyIp = ip;
      setImmediate(() => ac.abort());
      return true;
    },
  });
  assert.equal(readyIp, '45.67.89.1');
  assert.deepEqual(writes, [], 'non-Pixiv site must keep current node when improvement <= 100ms');

  // If current node is cooling (429), failover must switch even when delay improvement <= 100ms.
  const coolingController = makeController([[8000, { now: 'sg-1', all: names, type: 'Selector' }]]);
  const failoverPlan = await preferPixivNodes({
    controller: coolingController.controller,
    targets: [8000],
    occupied: () => false,
    isCooling: (node) => node.name === 'sg-1',
    scan: async () => [
      { name: 'sg-1', ip: '45.67.89.1', delay: 180 },
      { name: 'sg-2', ip: '45.67.89.2', delay: 170 },
    ],
  });
  assert.equal(failoverPlan.get(8000)?.name, 'sg-2');
  assert.deepEqual(coolingController.writes, [[8000, 'sg-2']]);
});
