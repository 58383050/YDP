import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import { performance } from 'node:perf_hooks';
import { createPerformanceDiagnostics } from '../../../src/server/perf/diagnostics.js';
import { createHandler } from '../../../src/server/http.js';

async function readRows(dir) {
  const names = (await fs.readdir(path.join(dir, 'perf-diagnostics')))
    .filter(name => name.endsWith('.ndjson'));
  const rows = [];
  for (const name of names) {
    const text = await fs.readFile(path.join(dir, 'perf-diagnostics', name), 'utf8');
    rows.push(...text.trim().split('\n').filter(Boolean).map(JSON.parse));
  }
  return rows;
}

test('performance diagnostics are bounded, async and rotate retained NDJSON', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-perf-log-'));
  const diagnostics = createPerformanceDiagnostics({ dataDir: dir, observe: false });
  t.after(async () => {
    await diagnostics.close();
    await fs.rm(dir, { recursive: true, force: true });
  });
  const started = performance.now();
  for (let i = 0; i < 5000; i += 1) diagnostics.record('scheduler.event', { queue: 'cover', i, text: 'x'.repeat(1800) });
  assert.ok(performance.now() - started < 500, 'recording must not wait for disk I/O');
  assert.ok(diagnostics.stats().queued <= 2048);
  await diagnostics.flush();
  const rows = await readRows(dir);
  assert.ok(rows.length <= 2048);
  assert.ok(rows.length > 0);
  assert.ok((await fs.readdir(path.join(dir, 'perf-diagnostics'))).length <= 6);
});

test('HTTP and detail scheduler events enter the same diagnostic stream', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-perf-http-'));
  const diagnostics = createPerformanceDiagnostics({ dataDir: dir, observe: false });
  const routes = [{ method: 'GET', path: '/api/health', handler: () => ({ ok: true }) }];
  const server = http.createServer(createHandler({ routes, staticRoot: null, diagnostics }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.close();
    await diagnostics.close();
    await fs.rm(dir, { recursive: true, force: true });
  });
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/health`);
  assert.equal(response.status, 200);
  diagnostics.scheduleEvent('detail', 'start', { workId: 7, token: 'secret-value' });
  diagnostics.snapshot('slow-request', { workId: 7 });
  await diagnostics.flush();
  const rows = await readRows(dir);
  assert.ok(rows.some(row => row.event === 'http.request' && row.detail.pathname === '/api/health'));
  assert.ok(rows.some(row => row.event === 'scheduler.event' && row.detail.queue === 'detail'));
  assert.ok(rows.some(row => row.event === 'stall.snapshot' && row.level === 'warn'));
  assert.equal(JSON.stringify(rows).includes('secret-value'), false);
});
