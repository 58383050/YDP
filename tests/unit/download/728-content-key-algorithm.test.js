// 728／716（一审 r13 §2.6.2／§2.8）：同一份字节的内容身份只有一个算法实现；
// 整包与流式落盘都从 content-key.js 取同一摘要工厂，writer 不另写哈希。
import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  contentKeyOfBytes,
  createContentHash,
} from '../../../src/server/library/content-key.js';
import { createOriginalSink, writeOriginal } from '../../../src/server/download/writer.js';

test('728 内容摘要算法唯一：md5 值固定，流式与整包同键', async (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'ck-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bytes = Buffer.from('abc');
  assert.equal(contentKeyOfBytes(bytes), crypto.createHash('md5').update(bytes).digest('hex'));

  const sink = createOriginalSink({ root: dir, relPath: 'A/a.jpg' });
  await sink.write(bytes.subarray(0, 1));
  await sink.write(bytes.subarray(1));
  const closed = await sink.close();
  sink.commit(closed);
  assert.equal(closed.contentKey, contentKeyOfBytes(bytes), '流式摘要与整包摘要同一算法');
  assert.equal(readFileSync(path.join(dir, 'A/a.jpg')).equals(bytes), true);

  const written = writeOriginal({ root: dir, relPath: 'A/b.jpg', bytes });
  assert.equal(written.contentKey, contentKeyOfBytes(bytes), '整包落盘同键');
});

test('728 writer 不另写哈希：摘要工厂只从 content-key.js 取', async () => {
  const source = await readFile(
    new URL('../../../src/server/download/writer.js', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(source, /createHash/, 'writer.js 不得另建哈希');
  assert.match(source, /createContentHash/, 'writer.js 经 content-key.js 的摘要工厂');
  assert.equal(typeof createContentHash, 'function');
});

