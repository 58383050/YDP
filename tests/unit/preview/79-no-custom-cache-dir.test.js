// B06 M3 seq 79 (G-CAND-85): 不新增自定义缓存磁盘/存放目录键；普通封面长期缓存与高清临时缓存独立并保持软件默认位置。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-79-' });

test('79 ui_pref 白名单、library status 与 SettingsDrawer 均不含自定义缓存目录/磁盘键', async () => {
  const srv = getServer();
  const forbiddenKeys = [
    'cacheDir', 'cache_dir', 'cachePath', 'cache_path',
    'previewDir', 'preview_dir', 'coverDir', 'cover_dir', 'cacheDisk', 'cache_disk',
  ];
  for (const key of forbiddenKeys) {
    const getRes = await srv.request('GET', `/api/ui-prefs/${key}`);
    assert.equal(getRes.status, 404, `禁止存在自定义缓存目录键：${key}`);
    const putRes = await srv.request('PUT', `/api/ui-prefs/${key}`, { value: 'D:\\custom' });
    assert.equal(putRes.status, 404, `禁止写入自定义缓存目录键：${key}`);
  }

  const libStatus = await srv.request('GET', '/api/library/status');
  assert.equal(libStatus.status, 200);
  const dirKeyPattern = /cache[-_]?dir|cache[-_]?path|preview[-_]?dir|cover[-_]?dir|cache[-_]?disk/i;
  for (const key of Object.keys(libStatus.body.status ?? {})) {
    assert.equal(dirKeyPattern.test(key), false, `library status 不得含缓存目录覆写键：${key}`);
  }

  const settings = fs.readFileSync(path.join(REPO_ROOT, 'src/web/shell/SettingsDrawer.vue'), 'utf8');
  assert.doesNotMatch(settings, /缓存目录|缓存路径|存放目录|cacheDir|previewDir|coverDir/i);
});

test('79 普通封面长期缓存默认落于 dataDir/cover 下，与正式图库分开', async () => {
  const srv = getServer();
  const artistDir = path.join(srv.libraryRoot, 'artist79');
  fs.mkdirSync(artistDir, { recursive: true });
  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 255, g: 0, b: 0 } },
  }).png().toBuffer();
  fs.writeFileSync(path.join(artistDir, '1.png'), png);

  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (10, '{\"Y\":\"artist79\"}', 'confirmed')").run();
    db.prepare("INSERT INTO artist_folder (artist_id, rel_path) VALUES (10, 'artist79')").run();
    const roundInfo = db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-79', 'incremental', 'closed', 1000, 1001)").run();
    const roundId = Number(roundInfo.lastInsertRowid);
    db.prepare('INSERT INTO work (id, created_at) VALUES (1, 1000)').run();
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (1, 'Y', '1', 'available')").run();
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Y', 1, 10, 'released', 1000, 'settled', 1001)").run(roundId);
    const vInfo = db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (1, 'Y', '1', NULL, 1000)").run();
    db.prepare("INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (10, 'artist79/1.png', 1, 1, ?)").run(Number(vInfo.lastInsertRowid));
  } finally {
    db.close();
  }

  const res = await srv.request('GET', '/api/cover/1');
  assert.equal(res.status, 200);
  assert.ok(fs.existsSync(path.join(srv.dataDir, 'cover')), '封面缓存默认应落在 dataDir/cover 下');
  assert.equal(fs.existsSync(path.join(srv.libraryRoot, 'cover')), false, '封面缓存不得混入图库根目录');
});
