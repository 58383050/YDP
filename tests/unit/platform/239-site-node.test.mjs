import test from 'node:test';
import assert from 'node:assert/strict';
import { createSiteLauncher } from '../../../src/server/platform/site-node.js';
import { createPixivPreference } from '../../../src/server/platform/pixiv-node-probe.js';

test('239 uses site target, cached ranking, excludes live and already assigned exits', async () => {
  const urls = [];
  const used = new Set(['1.1.1.1']);
  const names = ['first','second','third'];
  let scans = 0;
  const launch = createSiteLauncher({ origin: source => `https://${source}.example`, echoUrl: 'https://echo.example',
    runtimeOf: async () => ({}),
    async kernel(runtime, run, { port }) {
      let now = names[0];
      return run({ groups: async () => new Map([[port, { type: 'Selector', all: names, now }]]),
        select: async (target, name) => { now = name; } }, [], Promise.withResolvers().promise);
    },
    async scan(all, options) {
      scans++;
      urls.push(options.targetUrl);
      return all.map((name, index) => ({ name, delay: index, ip: `${index+1}.1.1.1` }));
    },
    probe: async (url, { egress }) => ({ ok: true, status: 200, headers: {}, body: `${egress.port-18000}.1.1.1` }),
  });
  for (const port of [18002, 18003]) {
    const stop = new AbortController();
    await launch({ source: 'D', port, occupied: ip => used.has(ip), reserved: () => [], signal: stop.signal,
      ready(ip) { used.add(ip); stop.abort(); return true; } });
  }
  assert.deepEqual(urls, ['https://d.example/favicon.ico']);
  assert.equal(scans, 1);
  assert.deepEqual([...used], ['1.1.1.1','2.1.1.1','3.1.1.1']);
});

test('239 new P reuses the latest full pool scan and rechecks the assigned listener', async () => {
  const nodes = ['used', 'spare'];
  const controller = port => {
    let now = nodes[0];
    return { groups: async () => new Map([[port, { now, type: 'Selector', all: nodes }]]),
      select: async (target, name) => { now = name; } };
  };
  const samples = new Map();
  const echoUrl = 'https://echo.example';
  const origin = () => 'https://pixiv.example';
  const calls = [];
  const probe = async (url, { egress }) => {
    calls.push(egress.port);
    return { ok: true, status: 200, headers: {}, body: egress.port === 7912 ? '8.8.8.8' : '8.8.4.4' };
  };
  const runtimeOf = async () => ({ controller: controller(7912) });
  const prefer = createPixivPreference(origin(), { runtimeOf, samples,
    runKernel: async (runtime, run) => run(controller(7913), [{ port: 7913, listener: 17913 }]) });
  await prefer({ reservedIp: '1.1.1.1', echoUrl, probe });
  const stop = new AbortController();
  const launch = createSiteLauncher({ origin, echoUrl, probe, runtimeOf, samples,
    kernel: async (runtime, run) => run(controller(18766), [], Promise.withResolvers().promise),
    scan: async () => assert.fail('unexpected second full scan') });
  await launch({ source: 'P', port: 18766, signal: stop.signal, reserved: () => [], occupied: ip => ip === '8.8.8.8',
    ready(ip) { assert.equal(ip, '8.8.4.4'); stop.abort(); return true; } });
  assert.deepEqual(calls.slice(-2), [18766,18766]);
});

test('generic ensureListener path auto-switches node on duplicate exit IP for any site', async () => {
  const used = new Set(['35.213.31.42']);
  const names = ['dup-node', 'alt-node'];
  let now = 'dup-node';
  const controller = {
    groups: async () => new Map([[8389, { type: 'Selector', all: names, now }]]),
    select: async (port, name) => { assert.equal(port, 8389); now = name; },
  };
  const stop = new AbortController();
  const launch = createSiteLauncher({
    origin: () => 'https://yande.re',
    echoUrl: 'https://echo.example',
    ensureListener: async () => true,
    runtimeOf: async () => ({ controller }),
    readNode: async () => now,
    scan: async all => all.map(name => ({ name, delay: 100, ip: name === 'dup-node' ? '35.213.31.42' : '1.2.3.4' })),
    probe: async url => ({ ok: true, status: 200, headers: {}, body: url.includes('echo') ? (now === 'dup-node' ? '35.213.31.42' : '1.2.3.4') : 'ok' }),
  });
  let selectedIp = null;
  let selectedNode = null;
  await launch({
    source: 'Y',
    port: 8389,
    signal: stop.signal,
    reserved: () => [],
    occupied: ip => used.has(ip),
    ready(ip, node) {
      if (used.has(ip)) return false;
      used.add(ip);
      selectedIp = ip;
      selectedNode = node;
      stop.abort();
      return true;
    },
  });
  assert.equal(now, 'alt-node');
  assert.equal(selectedNode, 'alt-node');
  assert.equal(selectedIp, '1.2.3.4');
});

test('generic ensureListener red case rejects with no_unique_exit when all candidate nodes collide', async () => {
  const used = new Set(['35.213.31.42']);
  const names = ['node-a', 'node-b'];
  let now = 'node-a';
  const controller = {
    groups: async () => new Map([[8390, { type: 'Selector', all: names, now }]]),
    select: async (port, name) => { now = name; },
  };
  const stop = new AbortController();
  const launch = createSiteLauncher({
    origin: () => 'https://generic.example',
    echoUrl: 'https://echo.example',
    ensureListener: async () => true,
    runtimeOf: async () => ({ controller }),
    readNode: async () => now,
    scan: async all => all.map(name => ({ name, delay: 100, ip: '35.213.31.42' })),
    probe: async url => ({ ok: true, status: 200, headers: {}, body: url.includes('echo') ? '35.213.31.42' : 'ok' }),
  });
  await assert.rejects(() => launch({
    source: 'G',
    port: 8390,
    signal: stop.signal,
    reserved: () => [],
    occupied: ip => used.has(ip),
    ready: ip => !used.has(ip),
  }), { message: 'no_unique_exit' });
});

test('generic ensureListener path auto-switches node when current node probe fails', async () => {
  const names = ['dead-node', 'healthy-node'];
  let now = 'dead-node';
  const invalidated = [];
  const controller = {
    groups: async () => new Map([[9004, { type: 'Selector', all: names, now }]]),
    select: async (port, name) => { assert.equal(port, 9004); now = name; },
  };
  const stop = new AbortController();
  const launch = createSiteLauncher({
    origin: () => 'https://danbooru.donmai.us',
    echoUrl: 'https://echo.example',
    ensureListener: async () => true,
    runtimeOf: async () => ({ controller }),
    readNode: async () => now,
    nodeExitStore: {
      asNameCache: () => ({ read: () => null, save: () => {} }),
      get: () => null,
      save: () => {},
      invalidate: ref => invalidated.push(ref),
    },
    scan: async all => all
      .filter(name => name === 'healthy-node')
      .map(name => ({ name, delay: 120, ip: '5.6.7.8' })),
    probe: async url => (now === 'dead-node'
      ? { ok: false, errorKind: 'timeout' }
      : { ok: true, status: 200, headers: {}, body: url.includes('echo') ? '5.6.7.8' : 'ok' }),
  });
  let selectedIp = null;
  let selectedNode = null;
  await launch({
    source: 'D',
    port: 9004,
    signal: stop.signal,
    reserved: () => [],
    occupied: () => false,
    ready(ip, node) {
      selectedIp = ip;
      selectedNode = node;
      stop.abort();
      return true;
    },
  });
  assert.equal(now, 'healthy-node');
  assert.equal(selectedNode, 'healthy-node');
  assert.equal(selectedIp, '5.6.7.8');
  assert.deepEqual(invalidated, ['dead-node']);
});

test('generic ensureListener red case rejects with no_unique_exit when current and all candidates fail probe', async () => {
  const names = ['dead-a', 'dead-b'];
  let now = 'dead-a';
  const controller = {
    groups: async () => new Map([[8500, { type: 'Selector', all: names, now }]]),
    select: async (port, name) => { now = name; },
  };
  const stop = new AbortController();
  const launch = createSiteLauncher({
    origin: () => 'https://rule34.xxx',
    echoUrl: 'https://echo.example',
    ensureListener: async () => true,
    runtimeOf: async () => ({ controller }),
    readNode: async () => now,
    scan: async () => [],
    probe: async () => ({ ok: false, errorKind: 'timeout' }),
  });
  await assert.rejects(() => launch({
    source: 'R34',
    port: 8500,
    signal: stop.signal,
    reserved: () => [],
    occupied: () => false,
    ready: () => true,
  }), { message: 'no_unique_exit' });
});

