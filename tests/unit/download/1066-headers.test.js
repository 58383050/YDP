// 1066/P：下载取件头由组合根注入；传输层不写死站点头。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { downloadHeadersOf } from '../../../src/server/download/headers.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createOriginalSink } from '../../../src/server/download/writer.js';

test('1066 P 原图取件头为 Pixiv 站点；其他来源不附加', () => {
  const clients = () => ({ origin: 'https://www.pixiv.net' });
  const headersOf = downloadHeadersOf({ clients });
  assert.deepEqual(headersOf({ url: 'https://i.pximg.net/img-original/a_p0.png' }), {
    referer: 'https://www.pixiv.net/',
  });
  assert.equal(headersOf({ url: 'https://yande.re/original/a.jpg' }), undefined);
  assert.equal(headersOf({ url: 'https://cdn.donmai.us/original/a.jpg' }), undefined);
});

test('1066 注入的取件头进入流式请求', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b06e-h-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const captured = [];
  const transfer = createHttpTransfer({
    headersOf: downloadHeadersOf({ clients: () => ({ origin: 'https://www.pixiv.net' }) }),
    getStream: async (url, options) => {
      captured.push(options.headers);
      await options.onChunk(Buffer.from([1, 2]));
      return { ok: true, status: 200 };
    },
    openSink: (task) => createOriginalSink({ root: dir, relPath: task.target_rel_path }),
  });
  await transfer({
    url: 'https://i.pximg.net/img-original/a_p0.png',
    stream: 1,
    target_rel_path: 'a/b.png',
  });
  assert.deepEqual(captured, [{ referer: 'https://www.pixiv.net/' }]);
});
