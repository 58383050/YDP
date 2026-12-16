import test from 'node:test';
import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { extractGallery, retireGalleryProxy } from '../../../src/server/platform/gallery-process.js';
import { LIMITS } from '../../../src/server/platform/limits.js';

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
  const active = Array.from({length:LIMITS.THEORETICAL_SLOT_CAP}, (_,i) => query(i));
  await Promise.all(active.map(it => it.next()));
  await Array.fromAsync(query('warm'));
  await Array.fromAsync(query('warm'));
  await Promise.all(active.map(it => it.next()));
  assert.equal(children.length,active.length+1);
});
