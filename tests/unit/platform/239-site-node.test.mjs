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
