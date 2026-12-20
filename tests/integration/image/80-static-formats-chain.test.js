// B06 M5 seq 80 (G-CAND-86): 常见静态格式链（JPEG、PNG、静态 WebP、静态 AVIF、静态 JXL）。
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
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
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { createPreviewRoutes } from '../../../src/server/preview/routes.js';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';
import { createHandler } from '../../../src/server/http.js';
import { metricsOfPair, comparePair } from '../../../src/server/similarity/comparator.js';
import { listenFree } from '../_listen.js';
import { admitJxlDecoder } from '../../../src/server/image/jxl-decoder.js';
import { jxlEncoderAvailable, makeNoise, makeRealJxl } from './_jxl-fixture.js';

const servers = [];
afterEach(async () => {
  await Promise.all(servers.splice(0).map((s) => new Promise((r) => s.close(r))));
});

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

  // 高清预览 /api/preview/hd：APNG 与动画 JXL 返回 415，静态 PNG 与静态 JXL 返回 200
  const byWork = new Map([[1, apng], [2, JXL_ANIM_CODESTREAM], [3, JXL_ANIM_CONTAINER], [4, staticPng], [5, await staticJxl(t)]]);
  const hd = createHdFetcher({
    factsOf: (workId) => ({ workId, pageKey: null, relPath: String(workId), versions: [] }),
    priority: { pick: () => 'Y' },
    clients: () => ({}),
    session: () => null,
    readBytes: (rel) => byWork.get(Number(rel)),
  });
  const api = http.createServer(
    createHandler({ routes: createPreviewRoutes({ cache: createPreviewCache({ fetchPreview: hd.fetchPreview }) }), staticRoot: null }),
  );
  const apiPort = await listenFree(api);
  servers.push(api);
  for (const dynId of [1, 2, 3]) {
    const res = await fetch(`http://127.0.0.1:${apiPort}/api/preview/hd/${dynId}`);
    assert.equal(res.status, 415, `workId=${dynId} 动图必须返回 415`);
  }
  assert.equal((await fetch(`http://127.0.0.1:${apiPort}/api/preview/hd/4`)).status, 200);
  assert.equal((await fetch(`http://127.0.0.1:${apiPort}/api/preview/hd/5`)).status, 200);

  // 封面生成器排除 APNG 与动画 JXL
  const coverGen = createCoverGenerator({
    cache: createCoverCache({ dataDir: dir }),
    factsOf: (workId) => ({ workId, artistId: 1, pageKey: null, relPath: String(workId), versions: [] }),
    priority: { pick: () => 'Y' },
    clients: () => ({}),
    session: () => null,
    readBytes: (rel) => byWork.get(Number(rel)),
  });
  assert.equal((await coverGen.getCover({ workId: 1 })).ok, false);
  assert.equal((await coverGen.getCover({ workId: 2 })).ok, false);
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
  const payloads = new Map([
    [1, { bytes: await makeNoise(48, 48, 'jpeg'), type: 'image/jpeg' }],
    [2, { bytes: await makeNoise(48, 48, 'png'), type: 'image/png' }],
    [3, { bytes: await makeNoise(48, 48, 'webp'), type: 'image/webp' }],
    [4, { bytes: await makeNoise(48, 48, 'avif'), type: 'image/avif' }],
    [5, { bytes: await staticJxl(t, 48, 48, 23), type: 'image/jxl' }],
  ]);

  const upstream = http.createServer((req, res) => {
    const entry = payloads.get(Number(req.url.slice(1)));
    if (!entry) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': entry.type });
    res.end(entry.bytes);
  });
  const upPort = await listenFree(upstream);
  servers.push(upstream);

  const hd = createHdFetcher({
    factsOf: (workId) => ({
      workId,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async ({ tags }) => ({ ok: true, works: [{ fileUrl: `http://127.0.0.1:${upPort}/${tags.slice(3)}` }] }) }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
  });
  const api = http.createServer(
    createHandler({ routes: createPreviewRoutes({ cache: createPreviewCache({ fetchPreview: hd.fetchPreview }) }), staticRoot: null }),
  );
  const apiPort = await listenFree(api);
  servers.push(api);

  for (const [id, entry] of payloads) {
    const res = await fetch(`http://127.0.0.1:${apiPort}/api/preview/hd/${id}`);
    assert.equal(res.status, 200, `workId=${id} (${entry.type})`);
    assert.equal(res.headers.get('content-type'), entry.type);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), entry.bytes);
  }
});

test('80 真实 HTTP 封面 /api/cover 与相似度消费：四可解码格式完成封面与相似度计算；JXL 无解码器时封面安全回退远端', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-80-formats-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const fallbackJpeg = await makeNoise(120, 80, 'jpeg');
  const localByWork = new Map([
    [1, await makeNoise(1000, 500, 'jpeg')],
    [2, await makeNoise(1000, 500, 'png')],
    [3, await makeNoise(1000, 500, 'webp')],
    [4, await makeNoise(1000, 500, 'avif')],
    [5, JXL_CONTAINER],
  ]);

  const remoteSrv = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'image/jpeg' });
    res.end(fallbackJpeg);
  });
  const remotePort = await listenFree(remoteSrv);
  servers.push(remoteSrv);

  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({
      workId,
      artistId: 1,
      pageKey: null,
      relPath: `${workId}.img`,
      versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async () => ({ ok: true, works: [{ fileUrl: `http://127.0.0.1:${remotePort}/cover.jpg` }] }) }),
    session: () => null,
    readBytes: (relPath) => localByWork.get(Number(relPath.replace('.img', ''))),
    maxCoverPx: 400,
  });
  const srv = http.createServer(createHandler({ routes: createCoverRoutes({ generator, viewItemsOf: () => [] }), staticRoot: null }));
  const port = await listenFree(srv);
  servers.push(srv);

  for (const id of [1, 2, 3, 4]) {
    const res = await fetch(`http://127.0.0.1:${port}/api/cover/${id}`);
    assert.equal(res.status, 200);
    const meta = await sharp(Buffer.from(await res.arrayBuffer())).metadata();
    assert.equal(meta.width, 400);
    assert.equal(meta.height, 200);
  }
  // JXL 无本地解码器时安全回退远端合法封面源，不崩溃
  const jxlCover = await fetch(`http://127.0.0.1:${port}/api/cover/5`);
  assert.equal(jxlCover.status, 200);

  // 相似度：JPEG / PNG / WebP / AVIF 同图均匹配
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

test('80 唯一格式权威收敛：preview/download/restore/cover/similarity 不得保留第二套嗅探或动图判定', () => {
  const hdSrc = fs.readFileSync(path.join(process.cwd(), 'src/server/preview/hd.js'), 'utf8');
  const pendingSrc = fs.readFileSync(path.join(process.cwd(), 'src/server/restore/pending.js'), 'utf8');
  const admissionSrc = fs.readFileSync(path.join(process.cwd(), 'src/server/download/size-admission.js'), 'utf8');
  const coverSrc = fs.readFileSync(path.join(process.cwd(), 'src/server/cover/fetcher.js'), 'utf8');
  const simSrc = fs.readFileSync(path.join(process.cwd(), 'src/server/similarity/comparator.js'), 'utf8');

  assert.match(hdSrc, /from '\.\.\/image\/format\.js'/);
  assert.equal(/function gifFrameCount|function webpIsAnimated|export function sniffContentType|export function isAnimatable/.test(hdSrc), false);
  assert.match(pendingSrc, /from '\.\.\/image\/format\.js'/);
  assert.match(admissionSrc, /from '\.\.\/image\/format\.js'/);
  assert.equal(/from 'sharp'/.test(admissionSrc), false, 'size-admission 不得绕过 image/format.js 直接调 sharp');
  assert.match(coverSrc, /from '\.\.\/image\/format\.js'/);
  assert.equal(/formatMap/.test(coverSrc), false, 'cover/fetcher 不得保留第二套 formatMap');
  assert.match(simSrc, /from '\.\.\/image\/format\.js'/);
});

// F-08：文件入口与缓冲入口共用同一准入分类；解码成功结果必带 input，不留二次解码分支；
// 结果根不得与 meta 重复携带 contentType。
test('80 图像准入分类与解码结果各只有一处表示', async () => {
  const formatSrc = fs.readFileSync(path.join(process.cwd(), 'src/server/image/format.js'), 'utf8');
  assert.equal((formatSrc.match(/function classifyImageSource/g) ?? []).length, 1, '准入分类唯一实现');
  // 完整读取必须把 full 传到同一分类入口：缓冲入口供正式下载完整校验，文件入口固定完整读取。
  assert.match(formatSrc, /classifyImageSource\(bufferSource\(buf\),\s*full\)/, '缓冲入口消费同一分类并传完整读取意图');
  assert.match(
    formatSrc,
    /withFileSource\(filePath,\s*src\s*=>\s*classifyImageSource\(src,\s*true\)\)/,
    '文件入口消费同一分类并按完整文件读取',
  );
  assert.equal(/function classifySource\b/.test(formatSrc), false, '文件入口不得另定义一套动图/非图取舍');

  const coverSrc = fs.readFileSync(path.join(process.cwd(), 'src/server/cover/fetcher.js'), 'utf8');
  assert.equal(/await decodeImage\(bytes\)/.test(coverSrc), false, '封面成功结果已含 input，不得留二次解码分支');

  const decoded = await decodeImage(await makeNoise(16, 16, 'png'));
  assert.deepEqual(Object.keys(decoded).sort(), ['input', 'meta'], '解码结果不得在根上重复携带 contentType');
});

