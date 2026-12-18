// B06 M5 seq 80 (G-CAND-86): 静态 JXL 全链（尺寸准入、原字节保存、高清预览、封面缩放与相似度）。
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import {
  sniffContentType,
  isAnimatable,
  decodeProbe,
} from '../../../src/server/image/format.js';
import { assertOriginalAdmission } from '../../../src/server/download/size-admission.js';
import { writeOriginal } from '../../../src/server/download/writer.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { createPreviewRoutes } from '../../../src/server/preview/routes.js';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createHandler } from '../../../src/server/http.js';
import { metricsOfPair, comparePair } from '../../../src/server/similarity/comparator.js';
import { listenFree } from '../_listen.js';
import { admitJxlDecoder } from '../../../src/server/image/jxl-decoder.js';
import { jxlEncoderAvailable, makeNoise, makeRealJxl, makeGradientJxl } from './_jxl-fixture.js';

const servers = [];
afterEach(async () => {
  await Promise.all(servers.splice(0).map((s) => new Promise((r) => s.close(r))));
});

test('80 静态 JXL 全链：尺寸准入、原字节保存、高清预览、封面缩放与相似度（运行期 libjxl 适配）', async (t) => {
  const capability = await admitJxlDecoder();
  assert.equal(
    capability.available,
    true,
    `JXL 解码器是正式支持格式的运行依赖；缺失时先跑 npm run preflight:jxl（reason=${capability.reason}）`,
  );
  if (!jxlEncoderAvailable(capability.command)) {
    assert.fail('本机 ffmpeg 未编入 libjxl 编码器，无法生成 JXL 全链夹具');
  }
  const jxl = await makeRealJxl(t, 1700, 770, 11, capability.command);
  assert.equal(sniffContentType(jxl), 'image/jxl');
  assert.equal(isAnimatable({ bytes: jxl }), false, '静态 JXL 不得误判动图');

  // 尺寸准入：运行期 sharp 无 libjxl 时由同一 format.js 经本机 libjxl 解码探测，仍按 GM-089 判尺寸。
  const probe = await decodeProbe(jxl, { full: true });
  assert.equal(probe.contentType, 'image/jxl');
  assert.equal(probe.width, 1700);
  assert.equal(probe.height, 770);
  await assertOriginalAdmission(jxl);

  // 原字节与原扩展名安全保存：不转码。
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'jxl-80-write-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const written = writeOriginal({ root, relPath: '画师甲/1700_p0.jxl', bytes: jxl, angle: 0 });
  assert.equal(path.extname(written.fileRelPath), '.jxl');
  assert.deepEqual(fs.readFileSync(path.join(root, written.fileRelPath)), jxl);

  // 高清预览：真实 HTTP 返回 200、image/jxl 与原字节。
  const hd = createHdFetcher({
    factsOf: (workId) => ({ workId, pageKey: null, relPath: null, versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }] }),
    priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async ({ tags }) => ({ ok: true, works: [{ fileUrl: `http://127.0.0.1:${upPort}/${tags.slice(3)}` }] }) }),
    session: () => null,
    readBytes: () => jxl,
  });
  const upstream = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'image/jxl' });
    res.end(jxl);
  });
  const upPort = await listenFree(upstream);
  servers.push(upstream);
  const api = http.createServer(
    createHandler({ routes: createPreviewRoutes({ cache: createPreviewCache({ fetchPreview: hd.fetchPreview }) }), staticRoot: null }),
  );
  const apiPort = await listenFree(api);
  servers.push(api);
  const hdRes = await fetch(`http://127.0.0.1:${apiPort}/api/preview/hd/1`);
  assert.equal(hdRes.status, 200);
  assert.equal(hdRes.headers.get('content-type'), 'image/jxl');
  assert.deepEqual(Buffer.from(await hdRes.arrayBuffer()), jxl);

  // 封面：本地 JXL 经同一解码适配缩放为 400px 宽 webp。
  const coverDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jxl-80-cover-'));
  t.after(() => fs.rmSync(coverDir, { recursive: true, force: true }));
  const generator = createCoverGenerator({
    cache: createCoverCache({ dataDir: coverDir }),
    factsOf: (workId) => ({ workId, artistId: 1, pageKey: null, relPath: '1.jxl', versions: [{ source: 'Y', sourcePid: '1', status: 'ok' }] }),
    priority: { pick: () => 'Y' },
    clients: () => ({}),
    session: () => null,
    readBytes: () => jxl,
    maxCoverPx: 400,
  });
  const cover = await generator.getCover({ workId: 1 });
  assert.equal(cover.ok, true);
  const meta = await sharp(cover.bytes).metadata();
  assert.equal(meta.width, 400);
  assert.equal(meta.height, 181);

  // 相似度：同一 JXL 与自身判 match，不再因缺少解码器被排除（用低频结构图，避免 32px 指纹被高频噪声抹平）。
  const gradient = await makeGradientJxl(t, 256, 256, capability.command);
  const metrics = await metricsOfPair(gradient, gradient);
  assert.equal(comparePair(metrics), 'match');
});

test('80 解码器存在时坏字节归入不可解码：完整图 200，截断图 502', async (t) => {
  const capability = await admitJxlDecoder();
  assert.equal(capability.available, true, `JXL 解码器必需（reason=${capability.reason}）`);
  if (!jxlEncoderAvailable(capability.command)) assert.fail('本机 ffmpeg 未编入 libjxl 编码器，无法生成坏字节夹具');

  const jxl = await makeRealJxl(t, 256, 128, 13, capability.command);
  const truncated = jxl.subarray(0, 32);
  assert.equal(sniffContentType(truncated), 'image/jxl');
  await assert.rejects(
    () => decodeProbe(truncated, { full: true }),
    (error) => error.code === 'download_undecodable',
    '已有解码器时坏字节不得伪装成 decoder_unavailable',
  );

  const byWork = new Map([[1, jxl], [2, truncated]]);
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

  const complete = await fetch(`http://127.0.0.1:${apiPort}/api/preview/hd/1`);
  assert.equal(complete.status, 200);
  assert.deepEqual(Buffer.from(await complete.arrayBuffer()), jxl);

  const broken = await fetch(`http://127.0.0.1:${apiPort}/api/preview/hd/2`);
  assert.equal(broken.status, 502, '有解码器时截断图不得走 200 成功路径');
  assert.equal((await broken.json()).error, 'preview_fetch_failed');
});

test('80 解码器缺失时明确报 decoder_unavailable（PATH 受限子进程）', () => {
  const moduleUrl = pathToFileURL(path.resolve(import.meta.dirname, '../../../src/server/image/jxl-decoder.js')).href;
  const script = `
    import { admitJxlDecoder, decodeJxlToPng } from ${JSON.stringify(moduleUrl)};
    const capability = await admitJxlDecoder();
    let code = null;
    try { await decodeJxlToPng(Buffer.from('ff0a', 'hex')); } catch (error) { code = error.code; }
    console.log(JSON.stringify({ available: capability.available, code }));
  `;
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (['PATH', 'R275_JXL_DECODER'].includes(key.toUpperCase())) delete env[key];
  }
  env.PATH = 'C:\\Windows\\System32';
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    encoding: 'utf8',
    cwd: 'C:\\Windows\\System32',
    env,
  });
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout.trim());
  assert.equal(output.available, false);
  assert.equal(output.code, 'decoder_unavailable');
});
