import test from 'node:test';
import assert from 'node:assert/strict';
import childProcess, { spawnSync } from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { requestClock } from '../../../src/server/platform/request-lanes.js';
import { extractGallery } from '../../../src/server/platform/gallery-process.js';
import { openDatabase, migrate } from '../../../src/server/db.js';

test('821 Bilibili actual sends resume slowly after risk and back off again on repeated 429', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 100 });
  const lane = requestClock({ platform: 'BILIBILI', proxy: 'http://127.0.0.1:18444' });
  for (const interval of [6000, 12000]) {
    lane.cool('300');
    context.mock.timers.tick(300000);
    await lane.worker().permit();
    let started = false;
    const send = lane.worker().permit().then(() => { started = true; });
    context.mock.timers.tick(interval - 1);
    await Promise.resolve();
    assert.equal(started, false);
    context.mock.timers.tick(1);
    await send;
  }
});

test('821 Bilibili risk response hands the extractor wait to the scheduler without sleeping', () => {
  const script = `
import runpy
from types import SimpleNamespace
from unittest.mock import patch
from gallery_dl.extractor.bilibili import BilibiliExtractor
worker = runpy.run_path('src/server/platform/gallery-worker.py')
with patch.object(BilibiliExtractor, 'request', return_value=SimpleNamespace(text='window._riskdata_')), \
     patch.object(BilibiliExtractor, 'wait', side_effect=AssertionError('blocking wait')):
    try:
        worker['collect']({'platform':'BILIBILI','url':'https://www.bilibili.com/opus/1234567890123456789'})
    except worker['exception'].AbortExtraction:
        pass`;
  const result = spawnSync(process.env.R275_PYTHON || 'python', ['-B', '-c', script], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { _retryAfter: '300' });
});

test('821 at most two Bilibili catalogs per port, detail still starts', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const ports = createSitePorts({ db });
  const held = Promise.withResolvers();
  const starts = [];
  const jobs = Array.from({ length: 5 }, () => ports.run('BILIBILI', () => {
    starts.push(Date.now());
    return held.promise;
  }, { category: 'catalog' }));
  for (let count = 0; count < 4; count++) context.mock.timers.tick(3000);
  assert.deepEqual(starts, [10000, 13000]);
  await ports.run('BILIBILI', () => starts.push(Date.now()), { category: 'preview', tier: 'detail' });
  assert.deepEqual(starts, [10000, 13000, 22000]);
  held.resolve({ ok: true });
  for (let count = 0; count < 4; count++) {
    await new Promise(resolve => setImmediate(resolve));
    context.mock.timers.tick(3000);
  }
  await Promise.all(jobs);
});

test('821 Bilibili backoff delays that port only and resumes the queue at expiry', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const ports = createSitePorts({ db });
  const result = await ports.run('BILIBILI', () => ({ outcome: 'http_429', retryAfter: '300' }), { category: 'catalog' });
  assert.equal(result.retryAfterMs, 300000);
  const starts = [];
  const next = ports.run('BILIBILI', () => starts.push(Date.now()), { category: 'catalog' });
  await ports.run('G', () => starts.push(Date.now()), { category: 'catalog' });
  context.mock.timers.tick(299999);
  assert.deepEqual(starts, [10000]);
  context.mock.timers.tick(1);
  await next;
  assert.deepEqual(starts, [10000, 310000]);
});

test('821 Bilibili risk abort reports http_429 with retryAfter instead of read_failed', () => {
  const script = `
import runpy
from types import SimpleNamespace
from unittest.mock import patch
from gallery_dl.extractor.bilibili import BilibiliExtractor
worker = runpy.run_path('src/server/platform/gallery-worker.py')
with patch.object(BilibiliExtractor, 'request', return_value=SimpleNamespace(text='window._riskdata_')), \\
     patch.object(BilibiliExtractor, 'wait', side_effect=AssertionError('blocking wait')):
    try:
        worker['collect']({'platform':'BILIBILI','url':'https://www.bilibili.com/opus/1234567890123456789'})
    except Exception as error:
        worker['worker_error'](error, {'platform':'BILIBILI'})`;
  const result = spawnSync(process.env.R275_PYTHON || 'python', ['-B', '-c', script], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr);
  const frames = result.stdout.trim().split(/\r?\n/).map(line => JSON.parse(line));
  assert.deepEqual(frames[0], { _retryAfter: '300' });
  assert.equal(frames[1]._workerError.outcome, 'http_429');
  assert.equal(frames[1]._workerError.code, 29);
  assert.equal(frames[1]._workerError.status, 429);
  assert.equal(frames[1]._workerError.retryAfter, '300');
  assert.equal(frames[2], null);
});

test('821 extractGallery cools requestClock on _retryAfter without yielding control frame', async context => {
  const proxy = 'http://127.0.0.1:18445';
  const child = Object.assign(new EventEmitter(), {
    stdin: new PassThrough(), stdout: new PassThrough(), exitCode: null,
    kill() {
      this.exitCode = 1;
      this.stdout.end();
      this.emit('close', 1);
    },
  });
  child.stdin.once('data', () => {
    child.stdout.write(JSON.stringify({ _retryAfter: '12' }) + '\n');
    child.stdout.write(JSON.stringify({ _workerError: { code: 29, status: 429, outcome: 'http_429', retryAfter: '12', message: 'AbortExtraction' } }) + '\n');
    child.stdout.write('null\n');
  });
  context.mock.method(childProcess, 'spawn', () => child);
  syncBuiltinESMExports();
  context.after(() => { context.mock.restoreAll(); syncBuiltinESMExports(); });
  const yielded = [];
  await assert.rejects(async () => {
    for await (const row of extractGallery({ platform: 'BILIBILI', url: 'https://space.bilibili.com/1/dynamic', proxy })) {
      yielded.push(row);
    }
  }, err => err.outcome === 'http_429' && err.retryAfter === '12' && err.status === 429);
  assert.deepEqual(yielded, []);
  const lane = requestClock({ platform: 'BILIBILI', proxy });
  await assert.rejects(() => lane.worker().permit(), err => err.outcome === 'http_429');
});
