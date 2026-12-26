// B06 M3 seq 741 (GM-139): 普通封面长期缓存持久化、原子写无 .part- 残留、按画师清理、与高清预览缓存相互独立。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { startServer } from '../../helpers/server-contract.mjs';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';

// 说明：竞态时序与 meta 改名故障注入依赖内部 Promise/fs 故障点，保留最小内部覆盖。
test('741 disk reads yield and a purge cannot resurrect an in-flight hit', async (context) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-async-'));
  context.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  const cache = createCoverCache({ dataDir });
  cache.write({ workId: 1, artistId: 10, bytes: Buffer.from('a1') });
  const pending = cache.read(1);
  cache.purgeArtist(10);
  assert.equal(await pending, null);
});

test('741 普通封面长期缓存跨重启保留，写盘失败无 .part- 残留，按画师清理且与高清预览缓存独立', async (t) => {
  const srv = await startServer(t);
  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 30, g: 90, b: 150 } },
  }).png().toBuffer();
  const db = srv.openDb();
  const baseTs = 1700000000000;
  const addArtist = (name) => Number(
    db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid,
  );
  const a10 = addArtist('C741A');
  const a20 = addArtist('C741B');
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('c-741', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );
  const seed = (artistId, pid, pageKey = null) => {
    const relPath = `${pid}_${pageKey ?? 's'}.png`;
    fs.writeFileSync(path.join(srv.libraryRoot, relPath), png);
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'Y', ?, 'available', ?)")
      .run(workId, String(pid), baseTs + pid);
    const versionId = Number(
      db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', ?, '20x20', ?, ?)")
        .run(workId, String(pid), pageKey, baseTs).lastInsertRowid,
    );
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)")
      .run(roundId, workId, artistId, baseTs);
    db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, 1, 1, ?)')
      .run(artistId, relPath, versionId);
    return workId;
  };
  const w1 = seed(a10, 1);
  const w2 = seed(a10, 2, 'p1');
  const w3 = seed(a20, 3);
  db.close();

  assert.equal((await srv.request('GET', `/api/cover/${w1}`)).status, 200);
  assert.equal((await srv.request('GET', `/api/cover/${w2}?pageKey=p1`)).status, 200);
  assert.equal((await srv.request('GET', `/api/cover/${w3}`)).status, 200);
  assert.equal(fs.readdirSync(path.join(srv.dataDir, 'cover')).some((n) => n.includes('.part-')), false, '不得残留 .part- 临时文件');

  // 高清临时缓存独立预热
  assert.equal((await srv.request('GET', `/api/preview/hd/${w1}`)).status, 200);
  const previewDir = path.join(srv.dataDir, 'preview-cache');
  const hdBinsBefore = fs.existsSync(previewDir) ? fs.readdirSync(previewDir).filter((n) => n.endsWith('.bin')).sort() : [];
  assert.equal(hdBinsBefore.length, 1);

  // 真重启验证长期缓存保留
  await srv.restart();
  assert.equal((await srv.request('GET', `/api/cover/${w1}?localOnly=1`)).status, 200);
  assert.equal((await srv.request('GET', `/api/cover/${w2}?pageKey=p1&localOnly=1`)).status, 200);
  assert.equal((await srv.request('GET', `/api/cover/${w3}?localOnly=1`)).status, 200);

  // 按画师清理 a10：a10 普通封面清除，a20 保留，HD 缓存不受影响
  assert.equal((await srv.request('POST', '/api/cover/purge-artist', { artistId: a10 })).status, 204);
  assert.equal((await srv.request('GET', `/api/cover/${w1}?localOnly=1`)).status, 404);
  assert.equal((await srv.request('GET', `/api/cover/${w2}?pageKey=p1&localOnly=1`)).status, 404);
  assert.equal((await srv.request('GET', `/api/cover/${w3}?localOnly=1`)).status, 200, '其他画师长期封面不受影响');
  const hdBinsAfter = fs.readdirSync(previewDir).filter((n) => n.endsWith('.bin')).sort();
  assert.deepEqual(hdBinsAfter, hdBinsBefore, '清理普通封面不得波及高清临时预览缓存');
});

test('741 F04 第二阶段 meta 替换失败时回滚已落盘 .bin 且后台排程无 unhandledRejection', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-741-f04-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const cache = createCoverCache({ dataDir: dir });
  const coverDir = path.join(dir, 'cover');
  fs.mkdirSync(path.join(coverDir, '9_single.meta.json'));

  assert.throws(() => cache.write({ workId: 9, pageKey: null, artistId: 1, contentType: 'image/png', bytes: Buffer.from([1, 2, 3]) }));
  assert.equal(fs.existsSync(path.join(coverDir, '9_single.bin')), false, 'meta 写入失败必须回滚删除孤立 .bin');
  assert.equal(fs.readdirSync(coverDir).some((n) => n.includes('.part-')), false);

  let unhandled = null;
  const onUnhandled = (err) => { unhandled = err; };
  process.once('unhandledRejection', onUnhandled);
  t.after(() => process.removeListener('unhandledRejection', onUnhandled));

  const timers = [];
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({ workId, artistId: 1, pageKey: null, relPath: null, versions: [{ source: 'Y', sourcePid: '9', status: 'ok' }] }),
    priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async () => ({ ok: true, works: [{ fileUrl: 'http://127.0.0.1/9.png' }] }) }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async () => ({ ok: true, status: 200, errorKind: null, headers: { contentType: 'image/png' }, body: Buffer.from('x') }),
    scheduleTimer: (fn) => { timers.push(fn); return fn; },
  });
  generator.schedule({ rest: [{ workId: 9 }] });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(unhandled, null, '后台写盘失败不得逃逸为 unhandledRejection');
  assert.equal(fs.existsSync(path.join(coverDir, '9_single.bin')), false);
});
