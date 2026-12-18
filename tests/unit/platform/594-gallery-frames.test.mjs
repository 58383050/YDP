import test from 'node:test';
import assert from 'node:assert/strict';
import { galleryFrames } from '../../../src/server/platform/gallery-frames.js';

test('594 control rows, UTF-8 and binary payloads may split at every byte', async () => {
  const bytes = Buffer.from('中文\nnull\r\n\0');
  const stream = Buffer.concat([
    Buffer.from('{"name":"中文"}\r\n' + JSON.stringify({ status: 200, _bodyLength: bytes.length }) + '\n'),
    bytes, Buffer.from('null\n{"_bodyLength":0}\nnull\n'),
  ]);
  for (const chunks of [[stream], Array.from(stream, value => Buffer.from([value]))]) {
    assert.deepEqual(await Array.fromAsync(galleryFrames(chunks)), [
      { name: '中文' }, { status: 200, body: bytes }, null, { body: Buffer.alloc(0) }, null,
    ]);
  }
});

test('594 partial body at EOF never publishes a successful response', async () => {
  const chunks = [Buffer.from('{"_bodyLength":50}\nshort\nnull\n')];
  assert.deepEqual(await Array.fromAsync(galleryFrames(chunks)), []);
});
