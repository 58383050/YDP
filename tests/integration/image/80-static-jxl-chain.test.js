// B06 M5 seq 80 (G-CAND-86): 静态 JXL 全链（尺寸准入、原字节保存、高清预览、封面缩放与相似度）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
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
import { metricsOfPair, comparePair } from '../../../src/server/similarity/comparator.js';
import { startServer } from '../../helpers/server-contract.mjs';
import { admitJxlDecoder } from '../../../src/server/image/jxl-decoder.js';
import { jxlEncoderAvailable, makeRealJxl, makeGradientJxl } from './_jxl-fixture.js';

function seedLocalWork(db, artistId, roundId, pid, relPath) {
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, 'Y', ?, 'available')").run(workId, String(pid));
  const versionId = Number(db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, 'Y', ?, NULL, 1)").run(workId, String(pid)).lastInsertRowid);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Y', ?, ?, 'released', 1, 'settled', 2)").run(roundId, workId, artistId);
  db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, 1, 1, ?)').run(artistId, relPath, versionId);
  return workId;
}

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

  // 高清预览与封面：经真实服务进程 HTTP 返回 200 image/jxl 原字节与保比例缩放 webp 封面。
  const srv = await startServer(t, { prefix: 'r275-jxl-chain-' });
  const artistDir = path.join(srv.libraryRoot, 'a');
  fs.mkdirSync(artistDir, { recursive: true });
  fs.writeFileSync(path.join(artistDir, '1.jxl'), jxl);
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'a', 'current', 'manual')").run(artistId);
  db.prepare("INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, 'a')").run(artistId);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-80-jxl', 'incremental', 'closed', 1, 2)").run().lastInsertRowid);
  const workId = seedLocalWork(db, artistId, roundId, 8001, 'a/1.jxl');
  db.close();

  const hdRes = await srv.request('GET', `/api/preview/hd/${workId}`);
  assert.equal(hdRes.status, 200);
  assert.equal(hdRes.headers.get('content-type'), 'image/jxl');
  assert.deepEqual(hdRes.buffer, jxl);

  const coverRes = await srv.request('GET', `/api/cover/${workId}`);
  assert.equal(coverRes.status, 200);
  const meta = await sharp(coverRes.buffer).metadata();
  assert.equal(meta.width, 800);
  assert.equal(meta.height, 362);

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

  const srv = await startServer(t, { prefix: 'r275-jxl-trunc-' });
  const artistDir = path.join(srv.libraryRoot, 'a');
  fs.mkdirSync(artistDir, { recursive: true });
  fs.writeFileSync(path.join(artistDir, 'ok.jxl'), jxl);
  fs.writeFileSync(path.join(artistDir, 'bad.jxl'), truncated);
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'a', 'current', 'manual')").run(artistId);
  db.prepare("INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, 'a')").run(artistId);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-80-trunc', 'incremental', 'closed', 1, 2)").run().lastInsertRowid);
  const okWorkId = seedLocalWork(db, artistId, roundId, 8002, 'a/ok.jxl');
  const badWorkId = seedLocalWork(db, artistId, roundId, 8003, 'a/bad.jxl');
  db.close();

  const complete = await srv.request('GET', `/api/preview/hd/${okWorkId}`);
  assert.equal(complete.status, 200);
  assert.deepEqual(complete.buffer, jxl);

  const broken = await srv.request('GET', `/api/preview/hd/${badWorkId}`);
  assert.equal(broken.status, 502, '有解码器时截断图不得走 200 成功路径');
  assert.equal(broken.body.error, 'preview_fetch_failed');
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
