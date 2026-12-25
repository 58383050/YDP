import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { requestClock } from '../../../src/server/platform/request-lanes.js';
import { requestInterval } from '../../../src/server/platform/request-interval.js';
import { firstPartySources } from '../../../src/server/platform/firstparty.js';
import { FULL, ajax, image, qualifyAll } from './port-pool-helpers.js';

for (const [task, interval] of [[ajax({ batchCount: 101 }), 1600], [image({ batchCount: 151 }), 1000]]) {
  test('93/821 P ' + task.kind + ' grants on time with four unfinished responses', async context => {
    context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
    const pool = createPortPool();
    pool.setQualification(7911, FULL);
    const started = [];
    const jobs = Array.from({ length: 5 }, () => pool.acquire(task).wait.then(grant => started.push(grant)));
    await Promise.resolve();
    for (let count = 1; count < 5; count++) {
      context.mock.timers.tick(interval - 1);
      await Promise.resolve();
      assert.equal(started.length, count);
      context.mock.timers.tick(1);
      await Promise.resolve();
      assert.equal(started.length, count + 1);
    }
    await Promise.all(jobs);
    for (const grant of started) grant.release();
  });
}

test('212/821 G and R34 share a proxy but have independent start clocks', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const db = openDatabase(':memory:');
  const held = Promise.withResolvers();
  context.after(() => {
    held.resolve({ ok: true });
    db.close();
  });
  migrate(db);
  const ports = createSitePorts({ db });
  const starts = [];
  const jobs = ['G','G','G','G','R34','R34'].map(site => ports.run(site, () => {
    starts.push([site, Date.now()]);
    return held.promise;
  }));
  assert.deepEqual(starts, [['G',10000],['R34',10000]]);
  context.mock.timers.tick(400);
  context.mock.timers.tick(400);
  assert.deepEqual(starts.slice(2), [['G',10400],['G',10800]]);
  context.mock.timers.tick(200);
  assert.deepEqual(starts.at(-1), ['R34',11000]);
  context.mock.timers.tick(200);
  assert.deepEqual(starts.at(-1), ['G',11200]);
  held.resolve({ ok: true });
  await Promise.all(jobs);
});


test('93/821 all eight P ports sustain independent five-minute Ajax and batch windows', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const pool = createPortPool();
  qualifyAll(pool);
  const held = [];
  async function fill(task, interval) {
    const byPort = new Map();
    for (let elapsed = 0; elapsed < 300000; elapsed += interval) {
      const wave = await Promise.all(Array.from({ length: 8 }, () => pool.acquire(task).wait));
      held.push(...wave);
      assert.equal(new Set(wave.map(grant => grant.port)).size, 8);
      assert.equal(Date.now(), 10000 + elapsed);
      for (const grant of wave) byPort.set(grant.port, (byPort.get(grant.port) ?? 0) + 1);
    }
    return [...byPort.values()];
  }
  const ajaxCounts = fill(ajax({ batchCount: 500 }), 1600);
  const imageCounts = fill(image({ batch: true }), 1000);
  for (let elapsed = 0; elapsed < 300000; elapsed += 200) {
    await Promise.resolve();
    await Promise.resolve();
    context.mock.timers.tick(200);
  }
  assert.deepEqual(await ajaxCounts, Array(8).fill(188));
  assert.deepEqual(await imageCounts, Array(8).fill(300));
  for (const grant of held) grant.release();
});


test('821 a queued catalog can prepare during the interval after the last ready send', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 100 });
  const clock = requestClock({ platform: 'G', proxy: 'http://127.0.0.1:8916' });
  await clock.worker().permit();
  const older = clock.worker().permit();
  const newcomer = clock.worker();
  let prepared = false;
  const ready = newcomer.prepare().then(() => { prepared = true; });
  assert.equal(prepared, false);
  context.mock.timers.tick(400);
  await older;
  assert.equal(prepared, true);
  await ready;
  const allowed = newcomer.permit().then(() => Date.now());
  context.mock.timers.tick(400);
  assert.equal(await allowed, 900);
});

test('819/821 every first-party source uses the fastest interval in its specified range', () => {
  const expected = {
    TWITTER: 3000, DEVIANTART: 3000, WEIBO: 2000, TUMBLR: 2000, BILIBILI: 3000,
    BLUESKY: 1500, SKEB: 1500, MISSKEY: 1500, PAWOO: 1500, ARTSTATION: 1500,
    NEWGROUNDS: 1500, LOFTER: 1500,
  };
  assert.deepEqual(Object.fromEntries(firstPartySources.map(site => [site, requestInterval(site)])), expected);
  assert.deepEqual(['D', 'Y', 'S', 'G', 'R34'].map(site => requestInterval(site)), [800, 800, 800, 400, 1000]);
  assert.deepEqual([requestInterval('P'), requestInterval('P', true)], [1600, 1000]);
});

test('821 different proxies have independent R34 and first-party grants and cooldowns', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 100 });
  const lane = (platform, port) => requestClock({ platform, proxy: 'http://127.0.0.1:' + port });
  const primary = lane('TWITTER', 8010);
  const secondary = lane('TWITTER', 8011);
  const r34A = lane('R34', 8010);
  const r34B = lane('R34', 8011);
  const calls = [];
  const start = clock => clock.worker().permit().then(() => calls.push(Date.now()));
  await Promise.all([start(primary), start(secondary), start(r34A), start(r34B)]);
  const jobs = [start(r34A), start(secondary)];
  const cancelled = primary.worker().permit();
  const unopened = primary.worker().prepare();
  primary.cool('12');
  await assert.rejects(cancelled, { outcome: 'http_429' });
  await assert.rejects(unopened, { outcome: 'http_429' });
  context.mock.timers.tick(999);
  await Promise.resolve();
  assert.deepEqual(calls, [100, 100, 100, 100]);
  context.mock.timers.tick(1);
  await Promise.resolve();
  context.mock.timers.tick(2000);
  await Promise.all(jobs);
  assert.deepEqual(calls, [100, 100, 100, 100, 1100, 3100]);
});

test('239/821 site-ports does not arm a dangling timer when backup port serves a request or on abort', async context => {
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  const armed = new Set();
  const realSetTimeout = globalThis.setTimeout;
  const realClearTimeout = globalThis.clearTimeout;
  context.mock.method(globalThis, 'setTimeout', (fn, delay, ...args) => {
    const id = realSetTimeout(() => {
      armed.delete(id);
      fn(...args);
    }, delay);
    armed.add(id);
    return id;
  });
  context.mock.method(globalThis, 'clearTimeout', id => {
    armed.delete(id);
    return realClearTimeout(id);
  });
  const ports = createSitePorts({
    db,
    pool: { exitOwner: () => null },
    wake() {},
    unbind() {},
    launch: async lane => lane.ready(`8.8.8.${lane.port - 18000}`),
  });
  ports.add({ source: 'Y', port: 18120 });
  ports.add({ source: 'Y', port: 18121 });
  ports.remove({ source: 'Y', port: 8377 });
  await ports.run('Y', () => ({ outcome: 'http_429', retryAfter: '71' }), { onlyPort: 18120 });
  const served = await ports.run('Y', route => route.port);
  assert.equal(served, 18121);
  assert.equal(armed.size, 0, 'empty queue must not leave a 71s cooldown timer armed');

  const stop = new AbortController();
  ports.restore(stop.signal);
  const waiting = ports.run('Y', route => route.port, { onlyPort: 18120 });
  assert.equal(armed.size, 1, 'pending waiter on cooling port arms one wake timer');
  stop.abort();
  assert.equal(armed.size, 0, 'restore abort must clear pending site queue timers');
  void waiting;
});
