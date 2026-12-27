// B05 M4 黑盒契约测试：动画类图片排除（方案 §5.2／§6 行 695）。
// 通过真实服务进程 GET /api/cover/:workId 验证：
// 判定按内容字节而非扩展名——ugoira(.zip)、多帧 GIF、含 ANIM/ANMF 的 WebP 排除（404）；
// 静态 GIF/静态 WebP/PNG/JPEG 按普通图片放行（200）；扩展名错配时以字节为准。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-preview-fmt-' });

// GIF 构造（按真实块结构）：逻辑屏幕描述符 7 字节后接 N 个图像描述符块。
function animatedGif(frames) {
  const head = Buffer.from('GIF89a', 'ascii');
  const lsd = Buffer.from([0x01, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00]);
  const parts = [head, lsd];
  for (let i = 0; i < frames; i += 1) {
    parts.push(Buffer.from([0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0]));
    parts.push(Buffer.from([0x02, 0x02, 0x4c, 0x01, 0x00]));
  }
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
}

function webpWithChunk(chunkId, payloadLength = 6) {
  const payload = Buffer.alloc(payloadLength);
  const riff = Buffer.alloc(12);
  riff.write('RIFF', 0, 'ascii');
  riff.writeUInt32LE(4 + 8 + payloadLength, 4);
  riff.write('WEBP', 8, 'ascii');
  const chunk = Buffer.alloc(8);
  chunk.write(chunkId, 0, 'ascii');
  chunk.writeUInt32LE(payloadLength, 4);
  return Buffer.concat([riff, chunk, payload]);
}

const ZIP = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]);
const GARBAGE = Buffer.from([0x01, 0x02, 0x03, 0x04]);

async function seedCases(srv) {
  const artistDir = path.join(srv.libraryRoot, 'fmtArtist');
  fs.mkdirSync(artistDir, { recursive: true });

  const base = sharp({ create: { width: 16, height: 16, channels: 3, background: { r: 20, g: 120, b: 220 } } });
  const png = await base.clone().png().toBuffer();
  const jpeg = await base.clone().jpeg().toBuffer();
  const webp = await base.clone().webp().toBuffer();
  const staticGif = await base.clone().gif().toBuffer();

  const cases = [
    { workId: 1, name: 'ugoira.zip', bytes: ZIP, expectOk: false, label: '.zip ugoira 排除' },
    { workId: 2, name: 'multi.gif', bytes: animatedGif(3), expectOk: false, label: '多帧 GIF 排除' },
    { workId: 3, name: 'anim.webp', bytes: webpWithChunk('ANIM'), expectOk: false, label: 'WebP ANIM 排除' },
    { workId: 4, name: 'anmf.webp', bytes: webpWithChunk('ANMF'), expectOk: false, label: 'WebP ANMF 排除' },
    { workId: 5, name: 'static.gif', bytes: staticGif, expectOk: true, label: '静态 GIF 放行' },
    { workId: 6, name: 'static.webp', bytes: webp, expectOk: true, label: '静态 WebP 放行' },
    { workId: 7, name: 'static.png', bytes: png, expectOk: true, label: 'PNG 放行' },
    { workId: 8, name: 'static.jpg', bytes: jpeg, expectOk: true, label: 'JPEG 放行' },
    { workId: 9, name: 'disguised-multi.jpg', bytes: animatedGif(2), expectOk: false, label: '伪装 .jpg 的多帧 GIF 按字节排除' },
    { workId: 10, name: 'disguised-anim.gif', bytes: webpWithChunk('ANIM'), expectOk: false, label: '伪装 .gif 的 WebP ANIM 按字节排除' },
    { workId: 11, name: 'disguised-ugoira.png', bytes: ZIP, expectOk: false, label: '伪装 .png 的 ZIP 按字节排除' },
    { workId: 12, name: 'disguised-static.zip', bytes: png, expectOk: true, label: '伪装 .zip 的静态 PNG 按字节放行' },
    { workId: 13, name: 'disguised-static.gif', bytes: webp, expectOk: true, label: '伪装 .gif 的静态 WebP 按字节放行' },
    { workId: 14, name: 'garbage.png', bytes: GARBAGE, expectOk: false, label: '非图像字节拒绝' },
  ];

  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (1, '{\"P\":\"fmtArtist\"}', 'confirmed')").run();
    db.prepare("INSERT INTO artist_folder (artist_id, rel_path) VALUES (1, 'fmtArtist')").run();
    const roundInfo = db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-fmt', 'incremental', 'closed', 1000, 1001)").run();
    const roundId = Number(roundInfo.lastInsertRowid);
    for (const c of cases) {
      const relPath = `fmtArtist/${c.name}`;
      fs.writeFileSync(path.join(srv.libraryRoot, relPath), c.bytes);
      db.prepare('INSERT INTO work (id, created_at) VALUES (?, 1000)').run(c.workId);
      // 使用无会话 P 来源确保本地拒绝（动图/非图）绝不会回落到公网抓取。
      db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, 'P', ?, 'available')").run(c.workId, String(99990000 + c.workId));
      db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'P', ?, 1, 'released', 1000, 'settled', 1001)").run(roundId, c.workId);
      const v = db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, 'P', ?, NULL, 1000)").run(c.workId, String(99990000 + c.workId));
      db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (1, ?, 1, 1, ?)').run(relPath, Number(v.lastInsertRowid));
    }
  } finally {
    db.close();
  }
  return cases;
}

test('695 动画类排除与内容权威：通过 GET /api/cover/:workId 按真实字节判定', async () => {
  const srv = getServer();
  const cases = await seedCases(srv);
  for (const c of cases) {
    const res = await srv.request('GET', `/api/cover/${c.workId}`);
    if (c.expectOk) {
      assert.equal(res.status, 200, `${c.label} 应返回 200，实际 ${res.status}`);
      assert.match(res.headers.get('content-type') ?? '', /^image\//, `${c.label} 应返回图像类型`);
      assert.ok(res.buffer.length > 0, `${c.label} 响应体非空`);
    } else {
      assert.equal(res.status, 404, `${c.label} 应排除并返回 404，实际 ${res.status}`);
    }
  }
});
