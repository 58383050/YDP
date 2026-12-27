import test from 'node:test';
import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { extractGallery, retireGalleryProxy } from '../../../src/server/platform/gallery-process.js';

function workerFixture(t) {
  let started = 0;
  t.mock.method(childProcess, 'spawn', () => {
    const child = Object.assign(new EventEmitter(), {
      stdin:new PassThrough(), stdout:new PassThrough(), exitCode:null, kill() { this.stdin.end(); }, ref() {}, unref() {},
    });
    for (const stream of [child.stdin,child.stdout]) stream.ref = stream.unref = () => {};
    const id = ++started;
    child.stdin.on('data', () => child.stdout.write(String(id) + '\nnull\n'));
    child.stdin.on('finish', () => { child.stdout.end(); child.emit('close',0); });
    return child;
  });
  syncBuiltinESMExports();
  t.after(() => { retireGalleryProxy('local'); t.mock.restoreAll(); syncBuiltinESMExports(); });
  const query = (key, tier = 'background', host = 'fixture') => extractGallery({
    url: 'https://' + host + '.invalid/post', proxy: 'local', platform: 'G',
    auth: { 'user-id': '42', 'api-key': key },
  }, { tier, signal: t.signal });
  return { query, count: () => started };
}

test('594 bounded backlog drains while a warm detail route stays reusable', { timeout: 10000 }, async t => {
  const { query, count } = workerFixture(t);
  const active = Array.from({ length: 6 }, (_, i) => query(String(i)));
  const first = await Promise.all(active.map(it => it.next()));
  assert.equal(new Set(first.map(row => row.value)).size, 6);
  const queued = Array.from({ length: 19 }, (_, i) => Array.fromAsync(query(String(i + 6))));
  const warm = await Array.fromAsync(query('warm', 'detail'));
  assert.equal(warm.length, 1);
  assert.deepEqual(await Array.fromAsync(query('warm', 'detail')), warm);
  assert.equal(count(), active.length + 1);
  await Promise.all(active.map(it => it.next()));
  assert.ok((await Promise.all(queued)).every(rows => rows.length === 1));
});

test('594 same credentials reuse a worker across origins, key rotation isolates it', async t => {
  const { query } = workerFixture(t);
  const [original] = await Array.fromAsync(query('one'));
  const [rotated] = await Array.fromAsync(query('two'));
  assert.notEqual(original, rotated);
  assert.deepEqual(await Array.fromAsync(query('one', 'background', 'other')), [original]);
  assert.deepEqual(await Array.fromAsync(query('two')), [rotated]);
});

test('821 R34 worker settles each actual HTTP attempt including an interrupted send', async context => {
  const child = Object.assign(new EventEmitter(), {
    stdin: new PassThrough(), stdout: new PassThrough(), exitCode: null,
    kill() { this.stdin.end(); },
  });
  context.mock.method(childProcess, 'spawn', () => child);
  syncBuiltinESMExports();
  context.after(() => { context.mock.restoreAll(); syncBuiltinESMExports(); });
  const events = [];
  const recorder = {
    attempt(port) { events.push(['start', port]); return events.length; },
    done(token, response) { events.push(['done', token, response?.status]); },
  };
  let writes = 0;
  child.stdin.on('data', () => {
    writes++;
    if (writes === 1) child.stdout.write('{"_requestStart":true}\n');
    if (writes === 2) child.stdout.write('{"_requestStatus":200}\n{"_requestStart":true}\n');
    if (writes === 3) {
      child.exitCode = 27;
      child.stdout.end();
      child.emit('close', 27);
    }
  });
  const query = { platform: 'R34', url: 'https://fixture.invalid/', proxy: 'local' };
  await assert.rejects(Array.fromAsync(extractGallery(query, { recorder, port: 7897 })), { outcome: 'connection' });
  assert.deepEqual(events, [['start', 7897], ['done', 1, 200], ['start', 7897], ['done', 3, undefined]]);
});

test('594 worker exit without a result distinguishes known errors from truncated output', async t => {
  const cases = [[26, 'gallery_unavailable'], [28, 'timeout'], [29, 'http_429'],
    [30, 'auth_invalid'], [1, 'read_failed'], [0, 'read_failed']];
  t.mock.method(childProcess, 'spawn', () => {
    const child = Object.assign(new EventEmitter(), { stdin: new PassThrough(), stdout: new PassThrough() });
    child.stdin.once('data', data => {
      child.exitCode = Number(new URL(JSON.parse(data).url).pathname.slice(1));
      child.stdout.end();
      child.emit('close', child.exitCode);
    });
    return child;
  });
  syncBuiltinESMExports();
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); });
  for (const [code, outcome] of cases) {
    const rows = extractGallery({ url: 'https://fixture.invalid/' + code });
    await assert.rejects(Array.fromAsync(rows), { outcome });
  }
});
