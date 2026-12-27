import test from 'node:test';
import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { extractGallery } from '../../../src/server/platform/gallery-process.js';

test('821 HTTP progress renews catalog idle timeout past 420 seconds while silence still times out', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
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
  let progressTicks = 0;
  const recorder = { attempt: () => events.push('send'), done: (token, result) => events.push(result?.status) };
  const query = { platform: 'G', url: 'https://example.invalid/' };
  const result = extractGallery(query, { recorder, onProgress: () => { progressTicks++; } }).next().catch(error => error.outcome);
  await new Promise(setImmediate);
  // Active pagination over 480s (4 x 120s) stays alive because each response resets the 180s idle timer.
  for (let i = 0; i < 4; i++) {
    child.stdout.write('{"_requestStart":true}\n');
    await new Promise(setImmediate);
    context.mock.timers.tick(120000);
    child.stdout.write('{"_requestStatus":200}\n');
    await new Promise(setImmediate);
  }
  assert.equal(await Promise.race([result, Promise.resolve('pending')]), 'pending');
  assert.equal(progressTicks, 4);
  // Once the worker stops emitting progress for 180s, it times out and kills the child.
  child.stdout.write('{"_requestStart":true}\n');
  await new Promise(setImmediate);
  context.mock.timers.tick(180000);
  await new Promise(setImmediate);
  assert.equal(await Promise.race([result, Promise.resolve('pending')]), 'timeout');
  assert.equal(events.at(-1), undefined);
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
