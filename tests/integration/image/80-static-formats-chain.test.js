// B06 M5 seq 80 (G-CAND-86): 常见静态格式链（JPEG、PNG、静态 WebP、静态 AVIF、静态 JXL）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {
  sniffContentType,
  isAnimatable,
  decodeProbe,
  decodeImage,
  ANIMATABLE_EXCLUDED,
} from '../../../src/server/image/format.js';
import { assertOriginalAdmission, assertOriginalFileAdmission } from '../../../src/server/download/size-admission.js';
import { writeOriginal } from '../../../src/server/download/writer.js';
import { downloadFileName, extensionOfUrl } from '../../../src/server/download/naming.js';
import { isImageFileName } from '../../../src/server/library/naming.js';
import { metricsOfPair, comparePair } from '../../../src/server/similarity/comparator.js';
import { startServer, startMockHttp } from '../../helpers/server-contract.mjs';
import { admitJxlDecoder } from '../../../src/server/image/jxl-decoder.js';
import { jxlEncoderAvailable, makeNoise, makeRealJxl } from './_jxl-fixture.js';

function seedZWork(db, artistId, roundId, pid, source = 'Z') {
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
  db.prepare('INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, ?, ?, ?)').run(workId, source, String(pid), 'available');
  const versionId = Number(db.prepare('INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, ?, ?, NULL, 1)').run(workId, source, String(pid)).lastInsertRowid);
  db.prepare('INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, ?, ?, ?, ?, 1, ?, 2)').run(roundId, source, workId, artistId, 'released', 'settled');
  return { workId, versionId };
}
function seedLocalWork(db, artistId, roundId, pid, relPath, source = 'Y') {
  const { workId, versionId } = seedZWork(db, artistId, roundId, pid, source);
  db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, 1, 1, ?)').run(artistId, relPath, versionId);
  return workId;
}
function seedArtistFolder(db, name = 'a') {
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare('INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, ?, ?)').run(artistId, name, 'current', 'manual');
  db.prepare('INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?)').run(artistId, name);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES (?, 'incremental', 'closed', 1, 2)").run(`b-80-${Math.random().toString(36).slice(2, 8)}`).lastInsertRowid);
  return { artistId, roundId };
}
async function startZMock(t, { probePng, resolvePost, resolveAsset }) {
  let origin = '';
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.searchParams.get('login') === 'invalid') return res.writeHead(403).end();
    if (url.pathname === '/artist.json') return res.writeHead(200, { 'content-type': 'application/json' }).end('[{"id":1,"name":"a"}]');
    if (url.pathname === '/tag.json') return res.writeHead(200, { 'content-type': 'application/json' }).end('[{"id":1,"name":"tag"}]');
    if (url.pathname === '/post.json') {
      const post = resolvePost(origin, url.searchParams.get('tags') ?? '');
      return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([post ?? { id: 9, md5: 'v9', width: 1700, height: 770, tags: 'a', file_url: `${origin}/v.png` }]));
    }
    if (url.pathname === '/v.png' && probePng) return res.writeHead(200, { 'content-type': 'image/png' }).end(probePng);
    const asset = resolveAsset(url.pathname);
    return asset ? res.writeHead(200, { 'content-type': asset.type }).end(asset.bytes) : res.writeHead(404).end();
  });
  origin = mock.baseUrl;
  return origin;
}

const JXL_CODESTREAM = Buffer.from([0xff, 0x0a, 0x00, 0x00, 0x01, 0x02]);
const JXL_CONTAINER = Buffer.from([
  0x00, 0x00, 0x00, 0x0c, 0x4a, 0x58, 0x4c, 0x20, 0x0d, 0x0a, 0x87, 0x0a,
  0x00, 0x00, 0x00, 0x14, 0x66, 0x74, 0x79, 0x70, 0x6a, 0x78, 0x6c, 0x20,
  0x00, 0x00, 0x00, 0x00, 0x6a, 0x78, 0x6c, 0x20,
]);
// 真实动画 JXL 码流头（96x64, all_default=0, extra_fields=1, have_animation=1）与大/小容器包装形态
const JXL_ANIM_CODESTREAM = Buffer.from('ff0a0f050d002027002d082800', 'hex');
function makeJxlContainer(rawCodestream, padBoxBytes = 0) {
  const boxes = [JXL_CONTAINER];
  if (padBoxBytes > 0) {
    const pad = Buffer.alloc(8 + padBoxBytes);
    pad.writeUInt32BE(pad.length, 0);
    pad.write('jxll', 4, 'ascii');
    boxes.push(pad);
  }
  const jxlc = Buffer.alloc(8 + rawCodestream.length);
  jxlc.writeUInt32BE(jxlc.length, 0);
  jxlc.write('jxlc', 4, 'ascii');
  rawCodestream.copy(jxlc, 8);
  boxes.push(jxlc);
  return Buffer.concat(boxes);
}
const JXL_ANIM_CONTAINER = makeJxlContainer(JXL_ANIM_CODESTREAM);

// 真实静态 JXL 夹具：运行期有解码器时，正例必须是可完整解码的字节，不能用签名占位冒充。
// 由测试用同一可执行程序现生成（生产不导出探针字节）。
async function staticJxl(t, width = 32, height = 32, seed = 21) {
  const capability = await admitJxlDecoder();
  if (!capability.available || !jxlEncoderAvailable(capability.command)) {
    assert.fail(`本机缺少可用的 libjxl 编解码器（reason=${capability.reason}）`);
  }
  return makeRealJxl(t, width, height, seed, capability.command);
}

function makeApng(basePng, largeTextBytes = 0) {
  // 在 IHDR（8 + 25 = 33 字节）后、首个 IDAT 前插入可选大 tEXt chunk 与标准 8 字节 acTL chunk
  const chunks = [basePng.subarray(0, 33)];
  if (largeTextBytes > 0) {
    const textData = Buffer.alloc(largeTextBytes, 0x41);
    const textChunk = Buffer.alloc(12 + textData.length);
    textChunk.writeUInt32BE(textData.length, 0);
    textChunk.write('tEXt', 4, 'ascii');
    textData.copy(textChunk, 8);
    chunks.push(textChunk);
  }
  const actlData = Buffer.from([0, 0, 0, 2, 0, 0, 0, 0]);
  const actl = Buffer.alloc(12 + actlData.length);
  actl.writeUInt32BE(actlData.length, 0);
  actl.write('acTL', 4, 'ascii');
  actlData.copy(actl, 8);
  chunks.push(actl, basePng.subarray(33));
  return Buffer.concat(chunks);
}

test('80 五格式嗅探与静态判定：JPEG/PNG/静态 WebP/静态 AVIF/静态 JXL 准确识别且非动图', async () => {
  const jpeg = await makeNoise(32, 32, 'jpeg');
  const png = await makeNoise(32, 32, 'png');
  const webp = await makeNoise(32, 32, 'webp');
  const avif = await makeNoise(32, 32, 'avif');

  const cases = [
    ['image/jpeg', jpeg, 'a.jpg'],
    ['image/png', png, 'a.png'],
    ['image/webp', webp, 'a.webp'],
    ['image/avif', avif, 'a.avif'],
    ['image/jxl', JXL_CODESTREAM, 'a.jxl'],
    ['image/jxl', JXL_CONTAINER, 'b.jxl'],
  ];
  for (const [mime, bytes, fileName] of cases) {
    assert.equal(sniffContentType(bytes), mime);
    assert.equal(isAnimatable({ bytes }), false);
    assert.equal(isImageFileName(fileName), true);
  }
});

test('80 统一解码探测与运行期能力检测：sharp 支持四格式实产解码准入；JXL 如实按运行期 libjxl 能力处理', async () => {
  for (const format of ['jpeg', 'png', 'webp', 'avif']) {
    const bytes = await makeNoise(1700, 770, format);
    const probe = await decodeProbe(bytes, { full: true });
    assert.equal(probe.contentType, `image/${format}`);
    assert.equal(probe.width, 1700);
    assert.equal(probe.height, 770);
    await assertOriginalAdmission(bytes);
  }

  const jxlSupported = Boolean(sharp.format.jxl?.input?.buffer);
  if (!jxlSupported) {
    const runtimeDecoder = (await admitJxlDecoder()).available;
    await assert.rejects(
      () => decodeProbe(JXL_CONTAINER, { full: true }),
      (err) => (runtimeDecoder
        ? err.code === 'download_undecodable'
        : err.code === 'decoder_unavailable' && err.contentType === 'image/jxl'),
      runtimeDecoder
        ? '运行期解码器存在时坏字节必须归入不可解码，不得误报能力缺失'
        : '运行期 sharp/libvips 无 libjxl 且无运行期解码器时必须如实报告 decoder_unavailable',
    );
  }
});

test('80 APNG 与动画 JXL 动图排除：静态 PNG/JXL 放行，APNG 与动画 JXL 在预览/下载/封面/相似度全链被排除', async (t) => {
  const staticPng = await makeNoise(1700, 770, 'png');
  const apng = makeApng(staticPng);

  assert.equal(sniffContentType(apng), 'image/png');
  assert.equal(isAnimatable({ bytes: apng }), true, '含 acTL 的 APNG 必须判为动图');
  assert.equal(isAnimatable({ bytes: staticPng }), false, '静态 PNG 不得误判');

  assert.equal(sniffContentType(JXL_ANIM_CODESTREAM), 'image/jxl');
  assert.equal(isAnimatable({ bytes: JXL_ANIM_CODESTREAM }), true, '动画 JXL 码流必须判为动图');
  assert.equal(isAnimatable({ bytes: JXL_ANIM_CONTAINER }), true, '动画 JXL 容器必须判为动图');
  assert.equal(isAnimatable({ bytes: JXL_CODESTREAM }), false, '静态 JXL 不得误判');

  // 下载准入（缓冲与文件流）排除 APNG（含 acTL 位于 64 KiB 之后的大元数据 APNG）与动画 JXL（含 >64 KiB 大容器）
  const largeMetaApng = makeApng(staticPng, 74000);
  const largeAnimJxlContainer = makeJxlContainer(Buffer.concat([JXL_ANIM_CODESTREAM, Buffer.alloc(750000)]), 0);
  const paddedAnimJxlContainer = makeJxlContainer(JXL_ANIM_CODESTREAM, 70000);
  assert.equal(isAnimatable({ bytes: largeMetaApng.subarray(0, 65536) }), false, '64 KiB 前缀尚未包含 acTL');
  assert.equal(isAnimatable({ bytes: largeMetaApng }), true);
  assert.equal(isAnimatable({ bytes: largeAnimJxlContainer }), true);
  assert.equal(isAnimatable({ bytes: paddedAnimJxlContainer }), true);

  await assert.rejects(() => assertOriginalAdmission(apng), (err) => err.code === ANIMATABLE_EXCLUDED);
  await assert.rejects(() => assertOriginalAdmission(largeMetaApng), (err) => err.code === ANIMATABLE_EXCLUDED);
  await assert.rejects(() => assertOriginalAdmission(largeAnimJxlContainer), (err) => err.code === ANIMATABLE_EXCLUDED);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apng-jxl-80-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const apngPath = path.join(dir, 'anim.png');
  const largeApngPath = path.join(dir, 'large-meta-anim.png');
  const largeJxlPath = path.join(dir, 'large-anim.jxl');
  const paddedJxlPath = path.join(dir, 'padded-anim.jxl');
  fs.writeFileSync(apngPath, apng);
  fs.writeFileSync(largeApngPath, largeMetaApng);
  fs.writeFileSync(largeJxlPath, largeAnimJxlContainer);
  fs.writeFileSync(paddedJxlPath, paddedAnimJxlContainer);
  await assert.rejects(() => assertOriginalFileAdmission(apngPath), (err) => err.code === ANIMATABLE_EXCLUDED);
  await assert.rejects(() => assertOriginalFileAdmission(largeApngPath), (err) => err.code === ANIMATABLE_EXCLUDED);
  await assert.rejects(() => assertOriginalFileAdmission(largeJxlPath), (err) => err.code === ANIMATABLE_EXCLUDED);
  await assert.rejects(() => assertOriginalFileAdmission(paddedJxlPath), (err) => err.code === ANIMATABLE_EXCLUDED);
  await assert.rejects(() => decodeProbe(JXL_ANIM_CODESTREAM), (err) => err.code === ANIMATABLE_EXCLUDED);

  // 相似度排除 APNG 与动画 JXL
  await assert.rejects(() => metricsOfPair(apng, staticPng), (err) => err.code === ANIMATABLE_EXCLUDED);
  await assert.rejects(() => metricsOfPair(JXL_ANIM_CODESTREAM, staticPng), (err) => err.code === ANIMATABLE_EXCLUDED);

  // 高清预览 /api/preview/hd 与封面 /api/cover（真实服务进程）：APNG 与动画 JXL 返回 415/404，静态 PNG 与静态 JXL 返回 200
  const srv = await startServer(t, { prefix: 'r275-80-anim-' });
  const artistDir = path.join(srv.libraryRoot, 'a');
  fs.mkdirSync(artistDir, { recursive: true });
  const files = [
    ['1.png', apng],
    ['2.jxl', JXL_ANIM_CODESTREAM],
    ['3.jxl', JXL_ANIM_CONTAINER],
    ['4.png', staticPng],
    ['5.jxl', await staticJxl(t)],
  ];
  for (const [name, buf] of files) fs.writeFileSync(path.join(artistDir, name), buf);
  const db = srv.openDb();
  const { artistId, roundId } = seedArtistFolder(db, 'a');
  const ids = files.map(([name], i) => seedLocalWork(db, artistId, roundId, 8100 + i, `a/${name}`));
  db.close();

  for (const i of [0, 1, 2]) {
    const res = await srv.request('GET', `/api/preview/hd/${ids[i]}`);
    assert.equal(res.status, 415, `workId=${ids[i]} 动图必须返回 415`);
    const cov = await srv.request('GET', `/api/cover/${ids[i]}`);
    assert.equal(cov.status, 404, `workId=${ids[i]} 动图封面必须返回 404`);
  }
  assert.equal((await srv.request('GET', `/api/preview/hd/${ids[3]}`)).status, 200);
  assert.equal((await srv.request('GET', `/api/preview/hd/${ids[4]}`)).status, 200);
});

test('80 原字节与原扩展名安全保存：五格式 writeOriginal 不转码、保留各自扩展名', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'format-80-write-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const fixtures = [
    ['jpg', await makeNoise(40, 40, 'jpeg')],
    ['png', await makeNoise(40, 40, 'png')],
    ['webp', await makeNoise(40, 40, 'webp')],
    ['avif', await makeNoise(40, 40, 'avif')],
    ['jxl', JXL_CONTAINER],
  ];
  for (let i = 0; i < fixtures.length; i += 1) {
    const [ext, bytes] = fixtures[i];
    const url = `https://i.pximg.net/img-original/img/2026/01/01/${100 + i}_p0.${ext}`;
    assert.equal(extensionOfUrl(url), ext);
    const name = downloadFileName({ source: 'p', sourcePid: 100 + i, pageIndex: 0, artistName: '画师甲', ext });
    const relPath = `画师甲/${name}`;
    const written = writeOriginal({ root, relPath, bytes, angle: 0 });
    assert.equal(path.extname(written.fileRelPath), `.${ext}`);
    assert.deepEqual(fs.readFileSync(path.join(root, written.fileRelPath)), bytes);
  }
});

test('80 真实 HTTP 高清预览 /api/preview/hd：五格式（含 JXL/AVIF）返回 200 与实际 Content-Type 原字节', async (t) => {
  const probePng = await makeNoise(1700, 770, 'png', 99);
  const payloads = new Map([
    [1, { bytes: await makeNoise(48, 48, 'jpeg'), type: 'image/jpeg' }],
    [2, { bytes: await makeNoise(48, 48, 'png'), type: 'image/png' }],
    [3, { bytes: await makeNoise(48, 48, 'webp'), type: 'image/webp' }],
    [4, { bytes: await makeNoise(48, 48, 'avif'), type: 'image/avif' }],
    [5, { bytes: await staticJxl(t, 48, 48, 23), type: 'image/jxl' }],
  ]);

  const origin = await startZMock(t, {
    probePng,
    resolvePost: (o, tags) => {
      const id = Number(tags.replace(/^id:/, ''));
      return id >= 1 && id <= 5 ? { id, md5: `m${id}`, width: 48, height: 48, tags: 'a', file_url: `${o}/img/${id}` } : null;
    },
    resolveAsset: (p) => (p.startsWith('/img/') ? payloads.get(Number(p.slice(5))) : null),
  });
  const srv = await startServer(t, { prefix: 'r275-80-hd-' });
  const reg = await srv.request('POST', '/api/sources/instances', { source: 'Z', origin });
  assert.equal(reg.status, 200);
  assert.equal(reg.body.passed, true);
  const db = srv.openDb();
  const { artistId, roundId } = seedArtistFolder(db, 'a');
  const workIds = new Map([...payloads.keys()].map((id) => [id, seedZWork(db, artistId, roundId, id).workId]));
  db.close();

  for (const [id, entry] of payloads) {
    const res = await srv.request('GET', `/api/preview/hd/${workIds.get(id)}`);
    assert.equal(res.status, 200, `workId=${id} (${entry.type})`);
    assert.equal(res.headers.get('content-type'), entry.type);
    assert.deepEqual(res.buffer, entry.bytes);
  }
});

test('80 真实 HTTP 封面 /api/cover 与相似度消费：四可解码格式完成封面与相似度计算；JXL 坏字节安全回退远端', async (t) => {
  const fallbackJpeg = await makeNoise(120, 80, 'jpeg');
  const origin = await startZMock(t, {
    resolvePost: (o, tags) => {
      const id = Number(tags.replace(/^id:/, '')) || 1;
      return { id, md5: `m${id}`, width: 120, height: 80, tags: 'a', preview_url: `${o}/cover.jpg`, sample_url: `${o}/cover.jpg`, file_url: `${o}/cover.jpg` };
    },
    resolveAsset: (p) => (p === '/cover.jpg' ? { type: 'image/jpeg', bytes: fallbackJpeg } : null),
  });

  const srv = await startServer(t, { prefix: 'r275-80-cover-' });
  const reg = await srv.request('POST', '/api/sources/instances', { source: 'Z', origin });
  assert.equal(reg.status, 200);
  const artistDir = path.join(srv.libraryRoot, 'a');
  fs.mkdirSync(artistDir, { recursive: true });
  const localFiles = [
    ['1.jpg', await makeNoise(1000, 500, 'jpeg')],
    ['2.png', await makeNoise(1000, 500, 'png')],
    ['3.webp', await makeNoise(1000, 500, 'webp')],
    ['4.avif', await makeNoise(1000, 500, 'avif')],
    ['5.jxl', JXL_CONTAINER],
  ];
  for (const [name, buf] of localFiles) fs.writeFileSync(path.join(artistDir, name), buf);

  const db = srv.openDb();
  const { artistId, roundId } = seedArtistFolder(db, 'a');
  const ids = localFiles.map(([name], i) => seedLocalWork(db, artistId, roundId, 8200 + i, `a/${name}`, 'Z'));
  db.close();

  for (const i of [0, 1, 2, 3]) {
    const res = await srv.request('GET', `/api/cover/${ids[i]}`);
    assert.equal(res.status, 200);
    const meta = await sharp(res.buffer).metadata();
    assert.equal(meta.width, 800);
    assert.equal(meta.height, 400);
  }
  const jxlCover = await srv.request('GET', `/api/cover/${ids[4]}`);
  assert.equal(jxlCover.status, 200);

  for (const fmt of ['jpeg', 'png', 'webp', 'avif']) {
    const bytes = await makeNoise(48, 48, fmt, 17);
    const metrics = await metricsOfPair(bytes, bytes);
    assert.equal(comparePair(metrics), 'match', `${fmt} 同图相似度应判 match`);
  }
  if (!sharp.format.jxl?.input?.buffer) {
    const runtimeDecoder = (await admitJxlDecoder()).available;
    await assert.rejects(
      () => metricsOfPair(JXL_CONTAINER, JXL_CONTAINER),
      (err) => (runtimeDecoder ? err.code === 'download_undecodable' : err.code === 'decoder_unavailable'),
    );
  }
});

test('80 解码结果结构唯一表示：不重复携带 contentType', async () => {
  const decoded = await decodeImage(await makeNoise(16, 16, 'png'));
  assert.deepEqual(Object.keys(decoded).sort(), ['input', 'meta'], '解码结果不得在根上重复携带 contentType');
});

