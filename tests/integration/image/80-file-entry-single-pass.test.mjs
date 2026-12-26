// 80 / F-08：文件入口只分类一次——同一文件不重复打开，同一头部不重复嗅探；
// JXL 适配分支复用同一分类结果，不整读后又重走一遍准备路径。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { decodeFileProbe, decodeProbe } from '../../../src/server/image/format.js';

const FORMAT_SRC = fs.readFileSync(path.resolve(import.meta.dirname, '../../../src/server/image/format.js'), 'utf8');

function spyFileReads() {
  const open = fs.openSync;
  const read = fs.readSync;
  const opens = [];
  const sniffReads = [];
  fs.openSync = (target, ...rest) => {
    opens.push(String(target));
    return open.call(fs, target, ...rest);
  };
  fs.readSync = (fd, buffer, offset, length, position) => {
    if (position === 0 && length === 12) sniffReads.push(length);
    return read.call(fs, fd, buffer, offset, length, position);
  };
  return {
    opens,
    sniffReads,
    restore() {
      fs.openSync = open;
      fs.readSync = read;
    },
  };
}

function tempFile(t, name, bytes) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-file-entry-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, name);
  fs.writeFileSync(file, bytes);
  return file;
}

// F-08：分类结果自带运行期解码路径，能力只查一次；两个入口都不得在分类之后重查同一能力。
function spyJxlCapability() {
  const original = sharp.format;
  let reads = 0;
  sharp.format = {
    ...original,
    get jxl() {
      reads += 1;
      return original.jxl;
    },
  };
  return {
    get reads() {
      return reads;
    },
    restore() {
      sharp.format = original;
    },
  };
}

test('80/F-08 文件入口对同一文件只打开一次、只嗅探一次头部（原生格式）', async (t) => {
  const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: { r: 1, g: 2, b: 3 } } })
    .png()
    .toBuffer();
  const file = tempFile(t, 'a.png', png);

  const spy = spyFileReads();
  let meta;
  try {
    meta = await decodeFileProbe(file);
  } finally {
    spy.restore();
  }

  assert.equal(meta.contentType, 'image/png');
  assert.equal(spy.opens.length, 1, '同一文件只打开一次');
  assert.equal(spy.sniffReads.length, 1, '同一 12 B 头部只读一次');
});

test('80/F-08 JXL 适配分支复用同一分类结果，不整读后重走准备路径', async (t) => {
  // 裸码流头足以分类；字节本身不可解码，两条分支都会如实拒绝，计数与异常无关。
  const file = tempFile(t, 'a.jxl', Buffer.concat([Buffer.from('ff0a', 'hex'), Buffer.alloc(98)]));

  const spy = spyFileReads();
  try {
    await assert.rejects(() => decodeFileProbe(file));
  } finally {
    spy.restore();
  }

  assert.equal(spy.sniffReads.length, 1, 'JXL 适配不得再嗅探一遍');
  // 一次分类（打开读 12 B 头）＋ 一次转换所需的整读；整读不得再走分类。
  assert.equal(spy.opens.length, 2, '分类一次 + 转换整读一次');

  const body = FORMAT_SRC.slice(FORMAT_SRC.indexOf('export async function decodeFileProbe'));
  assert.equal((body.match(/withFileSource\(/g) ?? []).length, 1, '文件入口只做一次分类');
  assert.equal(/sniffSource\(/.test(body), false, '分类之外不得再嗅探');
  assert.equal(/decodeProbe\(/.test(body), false, 'JXL 适配不得整读后重走准备路径');
});

// 裸码流头足以分类；字节不可解码，两条入口都如实拒绝，计数与异常无关。
const JXL_HEADER = Buffer.concat([Buffer.from('ff0a', 'hex'), Buffer.alloc(98)]);

test('80/F-08 缓冲入口对同一 JXL 只查一次解码能力', async () => {
  const spy = spyJxlCapability();
  try {
    await assert.rejects(() => decodeProbe(JXL_HEADER));
  } finally {
    spy.restore();
  }
  assert.equal(spy.reads, 1, '能力选择随分类结果一次给出，调用方不得重查');
});

test('80/F-08 文件入口对同一 JXL 只查一次解码能力', async (t) => {
  const file = tempFile(t, 'a.jxl', JXL_HEADER);
  const spy = spyJxlCapability();
  try {
    await assert.rejects(() => decodeFileProbe(file));
  } finally {
    spy.restore();
  }
  assert.equal(spy.reads, 1, '能力选择随分类结果一次给出，调用方不得重查');
});
