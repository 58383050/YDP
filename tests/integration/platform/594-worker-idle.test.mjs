import test from 'node:test';
import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { extractGallery, retireGalleryProxy } from '../../../src/server/platform/gallery-process.js';

test('594 busy workers do not evict a warm independent route', async t => {
  const children = [];
  t.mock.method(childProcess, 'spawn', () => {
    const child = Object.assign(new EventEmitter(), {
      stdin:new PassThrough(), stdout:new PassThrough(), exitCode:null, kill() { this.stdin.end(); }, ref() {}, unref() {},
    });
    for (const stream of [child.stdin,child.stdout]) stream.ref = stream.unref = () => {};
    child.stdin.on('data', () => child.stdout.write('1\nnull\n'));
    child.stdin.on('finish', () => { child.stdout.end(); child.emit('close',0); });
    children.push(child);
    return child;
  });
  syncBuiltinESMExports();
  t.after(() => { retireGalleryProxy('local'); t.mock.restoreAll(); syncBuiltinESMExports(); });
  const query = id => extractGallery({ url:'https://fixture.invalid', proxy:'local', auth:{id} });
  const active = Array.from({length:25}, (_,i) => query(i));
  await Promise.all(active.map(it => it.next()));
  await Array.fromAsync(query('warm'));
  await Array.fromAsync(query('warm'));
  await Promise.all(active.map(it => it.next()));
  assert.equal(children.length,active.length+1);
});

test('594 serial gallery requests reuse one worker across account and origin changes', async t => {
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
  t.after(() => { retireGalleryProxy('local'); t.mock.restoreAll(); syncBuiltinESMExports(); });
  const queries = [
    { url: 'https://one.invalid/post', auth: { id: 'one' }, proxy: 'local' },
    { url: 'https://two.invalid/post', auth: { id: 'two' }, proxy: 'local' },
    { url: 'https://three.invalid/post', auth: { id: 'three' }, proxy: 'local' },
  ];
  for (const query of queries) await Array.fromAsync(extractGallery(query));
  assert.equal(children.length, 1);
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
