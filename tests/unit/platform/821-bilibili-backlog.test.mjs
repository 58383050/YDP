import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { requestClock } from '../../../src/server/platform/request-lanes.js';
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
