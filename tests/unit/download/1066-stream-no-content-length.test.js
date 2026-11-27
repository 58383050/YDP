// 1066/DL-01：无 Content-Length 的合法分块响应不得判 download_size_mismatch；
// 有声明时仍按真实字节校验，不因放宽而关掉校验。
import test from 'node:test';
import assert from 'node:assert/strict';
import { httpStream } from '../../../src/server/platform/http-get.js';

function responseOf(chunks, contentLength) {
  let i = 0;
  const stream = new ReadableStream({
    pull(controller) {
      if (i >= chunks.length) {
        controller.close();
        return;
      }
      controller.enqueue(chunks[i]);
      i += 1;
    },
  });
  return {
    ok: true,
    status: 200,
    url: 'https://yande.re/original.jpg',
    body: stream,
    headers: { get: (name) => (name.toLowerCase() === 'content-length' ? contentLength : null) },
  };
}

test('1066 无 Content-Length 的分块响应按实际字节接收', async () => {
  const result = await httpStream('https://yande.re/original.jpg', {
    fetchImpl: async () => responseOf([new Uint8Array([1, 2]), new Uint8Array([3])], null),
    onChunk: async () => {},
  });
  assert.equal(result.bytes, 3);
  assert.equal(result.contentLength, null, '缺声明时不伪造 0');
});

test('1066 声明字节与实际不符仍失败', async () => {
  await assert.rejects(
    httpStream('https://yande.re/original.jpg', {
      fetchImpl: async () => responseOf([new Uint8Array([1, 2, 3])], 5),
      onChunk: async () => {},
    }),
    /download_size_mismatch/,
  );
});
