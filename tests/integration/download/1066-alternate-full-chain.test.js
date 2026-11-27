// 1066 / DL-01：站方同尺寸较小替代版全链——实得字节上限、被证伪后回落原件流式、有损提示读面透传。
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';

const root = process.cwd();
const load = (name) => import(pathToFileURL(resolve(root, name)));
const sharp = createRequire(resolve(root, 'package.json'))('sharp');
const { downloadIntegrationFixture, tick } = await load('tests/integration/download/_fixture.js');
const { assertOriginalAdmission } = await load('src/server/download/size-admission.js');

const ORIGINAL = 'https://files.yande.re/image/original/file.png';
const ALTERNATE = 'https://files.yande.re/jpeg/alternate/file.jpg';
const dimensions = { width: 2000, height: 900 };
const image = (color) => sharp({ create: { ...dimensions, channels: 3, background: color } });
const digest = (bytes) => createHash('md5').update(bytes).digest('hex');

function fixture(t, { originalBytes, advertisedOriginalSize, advertisedJpegSize, alt, size = dimensions }) {
  const transfers = [];
  const scheduled = [];
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1, artistName: 'Audit', sourcePid: '910', url: ORIGINAL,
      contentKey: digest(originalBytes),
      candidates: [
        { ...size, type: 'original', url: ORIGINAL, size: advertisedOriginalSize },
        { ...size, type: 'jpeg', url: ALTERNATE, size: advertisedJpegSize },
      ],
    }),
    transfer: async (task) => {
      transfers.push({ url: task.url, stream: task.stream });
      return { bytes: task.url === ORIGINAL ? originalBytes : alt };
    },
    schedule: (fn) => scheduled.push(fn),
    verifyOriginal: assertOriginalAdmission,
  });
  const artistId = Number(
    f.db.prepare("INSERT INTO artist(status) VALUES ('confirmed')").run().lastInsertRowid,
  );
  const workId = Number(f.db.prepare('INSERT INTO work(created_at) VALUES (1)').run().lastInsertRowid);
  f.db.prepare('INSERT INTO work_source(work_id,source,source_pid,status,posted_at) VALUES (?,?,?,?,?)')
    .run(workId, 'Y', '910', 'available', 1);
  const versionId = Number(
    f.db.prepare(
      'INSERT INTO work_version(work_id,source,source_pid,resolution,content_key,created_at) VALUES (?,?,?,?,?,?)',
    ).run(workId, 'Y', '910', `${size.width}x${size.height}`, digest(originalBytes), 1).lastInsertRowid,
  );
  return {
    ...f,
    artistId,
    versionId,
    request: () => f.service.requestCard({ workId, pageKey: null }),
    transfers: () => transfers,
    scheduled,
  };
}

async function settle(f, entered) {
  const id = entered.task?.id ?? entered.id;
  for (let i = 0; i < 1500; i += 1) {
    const row = f.repo.getTask(id);
    if (row.status !== 'running' && row.status !== 'pending') return row;
    await tick();
  }
  throw Error('task did not settle');
}

test('1066 合法替代版完成：任务行、面板历史与管理历史同一 lossy 事实', async (t) => {
  const original = await image('#213456').png().toBuffer();
  const alternate = await image('#213456').jpeg().toBuffer();
  const f = fixture(t, {
    originalBytes: original,
    alt: alternate,
    advertisedOriginalSize: 40 * 1024 * 1024,
    advertisedJpegSize: alternate.length,
  });
  f.service.start();
  const done = await settle(f, await f.request());
  assert.equal(done.status, 'completed');
  assert.equal(done.lossy, 1);
  assert.equal(digest(readFileSync(resolve(f.libraryRoot, done.target_rel_path))), digest(alternate));
  const [panelHistory] = f.panel().history;
  assert.equal(panelHistory.lossy, 1, '运行面板历史透传有损标记');
  assert.equal(f.history()[0].lossy, 1, '管理下载历史透传有损标记');
});

test('1066 实得字节不小于原件：同尺寸也不得登记完成', async (t) => {
  const original = await image('#213456').png().toBuffer();
  const alternate = await image('#213456').jpeg().toBuffer();
  // 合法 JPEG APP15 段把实际体积撑到原件声明体积之上；解码后仍是同尺寸图像。
  const app = Buffer.alloc(65537);
  app.writeUInt32BE(0xffefffff, 0);
  const padded = Buffer.concat([alternate.subarray(0, 2), ...Array(650).fill(app), alternate.subarray(2)]);
  const decoded = await sharp(padded).metadata();
  assert.deepEqual([decoded.width, decoded.height], [dimensions.width, dimensions.height]);
  const advertisedOriginalSize = 40 * 1024 * 1024;
  assert.ok(padded.length > advertisedOriginalSize);
  const f = fixture(t, {
    originalBytes: original,
    alt: padded,
    advertisedOriginalSize,
    advertisedJpegSize: alternate.length,
  });
  f.service.start();
  const done = await settle(f, await f.request());
  assert.equal(done.status, 'failed');
  assert.equal(done.url, ALTERNATE, '失败行保留被证伪的替代版事实');
  assert.deepEqual(
    { width: done.expected_width, height: done.expected_height },
    { width: dimensions.width, height: dimensions.height },
  );
  assert.deepEqual(f.transfers()[0], { url: ALTERNATE, stream: 0 }, '不合格替代先被实际取件');
  assert.equal(f.library.repo.listFiles(f.artistId).length, 0, '不合格替代不登记完成');
});

test('1066 替代被证伪：重新排队转走原件流式，按真实扩展名落盘', async (t) => {
  const original = await image('#213456').png().toBuffer();
  const shortJpeg = await sharp({
    create: { width: 1800, height: 800, channels: 3, background: '#213456' },
  }).jpeg().toBuffer();
  const f = fixture(t, {
    originalBytes: original,
    alt: shortJpeg,
    advertisedOriginalSize: 40 * 1024 * 1024,
    advertisedJpegSize: shortJpeg.length,
  });
  f.service.start();
  const failed = await settle(f, await f.request());
  assert.equal(failed.status, 'failed');
  assert.equal(f.scheduled.length, 1);
  f.scheduled.shift()();
  const second = await settle(f, failed);
  assert.ok(f.transfers().some((r) => r.url === ORIGINAL && r.stream === 1));
  assert.equal(second.lossy, 0);
  assert.equal(second.original_url, null);
  assert.equal(second.status, 'completed');
  assert.match(second.target_rel_path, /\.png$/);
  assert.equal(digest(readFileSync(resolve(f.libraryRoot, second.target_rel_path))), digest(original));
});
