import test from 'node:test';
import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { extractGallery } from '../../../src/server/platform/gallery-process.js';

test('821 HTTP progress cannot renew a catalog lease past 420 seconds', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const schedule = globalThis.setTimeout;
  let renewals = 0;
  context.mock.method(globalThis, 'setTimeout', (callback, delay, ...args) => {
    const timer = schedule(callback, delay, ...args);
    if (delay === 420000) timer.refresh = () => { renewals++; };
    return timer;
  });
  const child = Object.assign(new EventEmitter(), {
    stdin: new PassThrough(), stdout: new PassThrough(), exitCode: null,
    kill() {
      this.exitCode = 1;
      this.stdout.end();
      this.emit('close', 1);
    },
  });
  context.mock.method(childProcess, 'spawn', () => child);
  syncBuiltinESMExports();
  context.after(() => { context.mock.restoreAll(); syncBuiltinESMExports(); });
  const events = [];
  const recorder = { attempt: () => events.push('send'), done: (token, result) => events.push(result?.status) };
  const query = { platform: 'G', url: 'https://example.invalid/' };
  const result = extractGallery(query, { recorder }).next().catch(error => error.outcome);
  await new Promise(setImmediate);
  child.stdout.write('{"_requestStart":true}\n');
  await new Promise(setImmediate);
  context.mock.timers.tick(419000);
  child.stdout.write('{"_requestStatus":200}\n{"_requestStart":true}\n');
  await new Promise(setImmediate);
  context.mock.timers.tick(1000);
  await new Promise(setImmediate);
  assert.equal(await Promise.race([result, Promise.resolve('pending')]), 'timeout');
  assert.equal(renewals, 0);
  assert.deepEqual(events, ['send', 200, 'send', undefined]);
});

test('821 frequent short jobs cannot keep a worker idle past its retirement age', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const children = [];
  context.mock.method(childProcess, 'spawn', () => {
    const child = Object.assign(new EventEmitter(), {
      stdin: new PassThrough(), stdout: new PassThrough(), exitCode: null,
      ref() {}, unref() {}, kill() { this.stdin.end(); },
    });
    for (const stream of [child.stdin, child.stdout]) stream.ref = stream.unref = () => {};
    child.stdin.on('data', () => child.stdout.write('null\n'));
    child.stdin.on('finish', () => { child.stdout.end(); child.emit('close', 0); });
    children.push(child);
    return child;
  });
  syncBuiltinESMExports();
  context.after(() => { context.mock.restoreAll(); syncBuiltinESMExports(); });
  for (let job = 0; job < 10; job++) {
    await Array.fromAsync(extractGallery({ url: 'https://example.invalid/' }));
    context.mock.timers.tick(42000);
  }
  assert.equal(children.length, 1);
  assert.equal(children[0].stdin.writableEnded, true);
});
