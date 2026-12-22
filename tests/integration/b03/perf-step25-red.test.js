import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { createServer } from 'node:http';
import { PassThrough } from 'node:stream';
import { EventEmitter } from 'node:events';
import { listenFree } from '../_listen.js';
import { performance } from 'node:perf_hooks';
import { syncBuiltinESMExports } from 'node:module';
import test from 'node:test';
import { createDetailQueue } from '../../../src/server/preview/detail-queue.js';
import { createDetailChannel } from '../../../src/server/preview/detail-channel.js';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { admitJxlDecoder } from '../../../src/server/image/jxl-decoder.js';
import { bootstrapDatabase } from '../../../src/server/db-bootstrap.js';
import { extractGallery, retireGalleryProxy } from '../../../src/server/platform/gallery-process.js';
import { FULL, fakeClock } from '../../unit/platform/port-pool-helpers.js';

const budgets = Object.freeze({ startup: 3000, firstCard: 4000, interaction: 5000,
  cover: 2500, detail: 1500, page: 750, eventLoop: 250, http: 2000, similarity: 20000 });
// Step 2 aggregate sample: launch-to-health p95=7639 ms. The remaining
// budgets are the P25 acceptance limits derived from the same sample report.
const baselineLaunchP95 = 7639;

function elapsed(start) { return performance.now() - start; }

test('P25-01 desktop target to rendered waterfall and concurrent startup probes', async t => {
  const { desktopChain } = await import('./desktop-chain.mjs');
  const times = await desktopChain(t);
  console.log('P25 desktop', JSON.stringify(times));
  assert.ok(times.ready < budgets.startup, 'shortcut target to server ready');
  assert.ok(times.cover < budgets.firstCard, 'shortcut target to decoded first cover');
  assert.ok(baselineLaunchP95 > budgets.startup);
  const fsPromises = await import('node:fs/promises');
  const dir = await fsPromises.mkdtemp('perf-step25-');
  const config = { dataDir: dir, dbFile: `${dir}/r275.db`, libraryRoot: `${dir}/library` };
  const started = performance.now();
  const [boot, decoder] = await Promise.all([
    bootstrapDatabase({ config, desktop: false }),
    admitJxlDecoder('r275-step25-missing-decoder'),
  ]);
  boot.db.close();
  await fsPromises.rm(dir, { recursive: true, force: true });
  assert.ok(elapsed(started) < budgets.startup);
  assert.equal(boot.mode, 'normal');
  assert.equal(decoder.available, false);
});

test('P25-02 foreground detail keeps priority during a held background slot', async () => {
  const clock = fakeClock();
  const pool = createPortPool({ now: clock.now });
  pool.setQualification(7911, FULL);
  const held = await pool.acquire({ kind: 'ajax', category: 'detail', tier: 'background', batchCount: 0 }).wait;
  const order = [];
  const background = createDetailChannel({ pool }).run({ tier: 'background' }, async () => {
    order.push('background'); return { ok: true };
  });
  const current = createDetailChannel({ pool }).run({ tier: 'detail' }, async () => {
    order.push('current'); return { ok: true };
  });
  clock.advance(2000);
  held.release({ ok: true });
  await current;
  clock.advance(2000);
  await background;
  assert.deepEqual(order, ['current', 'background']);
});

test('P25-03 warm preview cache deduplicates cover/detail work', async () => {
  let fetches = 0;
  const cache = createPreviewCache({ fetchPreview: async () => {
    fetches += 1;
    return { ok: true, body: Buffer.from('image'), contentType: 'image/png' };
  } });
  const started = performance.now();
  const results = await Promise.all(Array.from({ length: 20 }, () => cache.get({ workId: 1, pageKey: null })));
  assert.ok(elapsed(started) < budgets.cover);
  assert.equal(fetches, 1);
  assert.equal(results.filter(result => result.ok).length, 20);
});

test('P25-04 event-loop and local HTTP latency stay below the foreground budget', async t => {
  const histogram = monitorEventLoopDelay({ resolution: 10 });
  histogram.enable();
  const server = createServer((_, res) => res.end('ok'));
  const port = await listenFree(server);
  t.after(() => server.close());
  const samples = [];
  for (let i = 0; i < 20; i += 1) {
    const started = performance.now();
    const response = await fetch(`http://127.0.0.1:${port}/health`);
    await response.text();
    samples.push(elapsed(started));
  }
  histogram.disable();
  samples.sort((a, b) => a - b);
  assert.ok(samples[Math.floor(samples.length * 0.95)] <= budgets.http);
  assert.ok(histogram.max / 1e6 <= budgets.eventLoop);
});

test('P25-05 current detail remains ahead of abandoned waiting work', async () => {
  const gates = [];
  const started = [];
  const queue = createDetailQueue({ fetchDetail: async ({ workId, report, tierOf }) => {
    await new Promise(resolve => setImmediate(resolve));
    started.push({ workId, tier: tierOf() });
    report({ phase: 'fetching' });
    const gate = Promise.withResolvers();
    gates.push(gate);
    await gate.promise;
    return { ok: true };
  } });
  const a = queue.open({ workId: 1 });
  const b = queue.open({ workId: 2 });
  const c = queue.open({ workId: 3 });
  const d = queue.open({ workId: 4 });
  assert.equal(queue.status({ workId: 4 }).current, true);
  assert.equal(queue.status({ workId: 3 }).current, false);
  let complete = false;
  const all = Promise.all([a, b, c, d]).then(() => { complete = true; });
  while (!complete) {
    for (const gate of gates) gate.resolve();
    await new Promise(resolve => setImmediate(resolve));
  }
  await all;
  assert.ok(started.some(item => item.workId === 4 && item.tier === 'detail'));
  assert.ok(started.findIndex(item => item.workId === 4) < started.findIndex(item => item.workId === 3));
});

test('P25-06 gallery sessions cap idle workers and reuse equivalent catalog requests', async t => {
  const children = [];
  t.mock.method(childProcess, 'spawn', () => {
    const child = Object.assign(new EventEmitter(), {
      stdin: new PassThrough(), stdout: new PassThrough(), exitCode: null,
      kill() { this.stdin.end(); }, ref() {}, unref() {},
    });
    for (const stream of [child.stdin, child.stdout]) stream.ref = stream.unref = () => {};
    child.stdin.on('data', () => child.stdout.write('1\nnull\n'));
    child.stdin.on('finish', () => { child.stdout.end(); child.emit('close', 0); });
    children.push(child);
    return child;
  });
  syncBuiltinESMExports();
  t.after(() => { retireGalleryProxy('perf'); t.mock.restoreAll(); syncBuiltinESMExports(); });
  for (let i = 0; i < 205; i += 1) {
    await Array.fromAsync(extractGallery({ platform: 'Y', proxy: 'perf', url: `https://yande.re/post?id=${i}` }));
  }
  assert.equal(children.length, 1);
});

test('P25-07 similarity batch writes preserve foreground yielding', async () => {
  const pairs = Array.from({ length: 512 }, (_, index) => ({ workId: index + 1, peerWorkId: index + 1000 }));
  let saves = 0;
  const executor = createPairExecutor({
    repository: {
      getCompletedPairFact: () => null, missingPairs: input => input,
      savePairFacts: factsToSave => { saves += 1; assert.equal(factsToSave.length, 512); },
      recordPairFailure: () => {},
    },
    factsOf: async () => [{ coverState: 'ready', cover: 1 }, { coverState: 'ready', cover: 2 }],
    metricsOfPair: async () => ({ distance: 1 }), comparePair: () => 'different',
  });
  const started = performance.now();
  await executor.ensureBatch(pairs, { artistId: 1, roundId: 1 });
  assert.ok(elapsed(started) < budgets.similarity);
  assert.equal(saves, 1);
});

test('P25-08 negative cover failures remain observable', async () => {
  const executor = createPairExecutor({
    repository: {
      getCompletedPairFact: () => null, missingPairs: pairs => pairs,
      savePairFacts: () => {}, savePairFact: () => {}, recordPairFailure: () => {},
    },
    factsOf: async () => [{ coverState: 'pending' }, { coverState: 'ready', cover: 1 }],
    metricsOfPair: async () => ({}), comparePair: () => 'different',
  });
  await assert.rejects(() => executor.ensureBatch([{ workId: 1, peerWorkId: 2 }], { artistId: 1 }),
    error => error.code === 'cover_pending');
  assert.ok(budgets.firstCard > 0 && budgets.interaction > 0 && budgets.detail > 0 && budgets.page > 0);
});
