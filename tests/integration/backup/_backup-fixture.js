// B07 M1 备份域集成测试夹具：真实 SQLite 库 + 临时目录 + 真实迁移。
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

export function createBackupEnv(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b07-m1-'));
  const dataDir = path.join(dir, 'data');
  const libraryRoot = path.join(dir, '1an');
  const backupDir = path.join(dir, '1an_backup');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(libraryRoot, { recursive: true });
  fs.mkdirSync(backupDir, { recursive: true });
  const dbFile = path.join(dataDir, 'r275.db');
  const db = openDatabase(dbFile);
  migrate(db);
  const cleanups = [() => { try { db.close(); } catch { /* already closed */ } }];
  t.after(() => {
    while (cleanups.length) {
      try { cleanups.pop()(); } catch { /* ignore */ }
    }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 6, retryDelay: 50 });
  });
  return { dir, dataDir, libraryRoot, backupDir, dbFile, db, trackCleanup: (fn) => cleanups.push(fn) };
}

export function seedManagedData(db, { now = 1_700_000_000_000, suffix = 'a', libraryRoot = null, backupDir = null } = {}) {
  const libRoot = libraryRoot ?? `/tmp/lib-${suffix}`;
  const bkpDir = backupDir ?? `${libRoot}_backup`;
  db.prepare(
    "INSERT INTO library_config (id, library_root, backup_dir, backup_dir_source) VALUES (1, ?, ?, 'default') ON CONFLICT(id) DO NOTHING",
  ).run(libRoot, bkpDir);
  const artistRes = db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run();
  const artistId = Number(artistRes.lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, 'current', 'manual')").run(
    artistId,
    `画师_${suffix}_${artistId}`,
  );
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name) VALUES (?, 'P', ?, ?)").run(
    artistId,
    `uid_${suffix}_${artistId}`,
    `账号_${suffix}`,
  );
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (?)').run(artistId);
  db.prepare('INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?)').run(artistId, `画师_${suffix}`);

  const workRes = db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now);
  const workId = Number(workRes.lastInsertRowid);
  db.prepare(
    "INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'P', ?, 'available', ?, ?)",
  ).run(workId, `pid_${suffix}_${workId}`, `https://example.invalid/${workId}`, now - 1000);
  db.prepare(
    "INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, created_at) VALUES (?, 'P', ?, '1000x1000', ?, 'p0', ?)",
  ).run(workId, `pid_${suffix}_${workId}`, `ck_${suffix}_${workId}`, now);
  db.prepare("INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, '[\"tag1\"]', 'P', ?)").run(
    workId,
    now,
  );
  db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned) VALUES (?, ?, 1, 1)').run(
    artistId,
    `画师_${suffix}/work_${workId}.jpg`,
  );
  db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)').run(
    artistId,
    'P',
    workId,
    now,
  );

  const roundRes = db
    .prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES (?, 'incremental', 'closed', ?, ?)")
    .run(`batch_${suffix}_${now}_${workId}`, now - 5000, now);
  const roundId = Number(roundRes.lastInsertRowid);
  db.prepare(
    "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, settlement, created_at) VALUES (?, 'P', ?, ?, 'released', 'settled', ?)",
  ).run(roundId, workId, artistId, now);
  db.prepare("INSERT INTO crawl_participation (batch_id, artist_id, source, first_at) VALUES (?, ?, 'P', ?)").run(
    `batch_${suffix}_${now}_${workId}`,
    artistId,
    now - 4000,
  );
  db.prepare("INSERT INTO crawl_round_stat (round_id, taken_at, snapshot_json) VALUES (?, ?, '{\"total\":1}')").run(
    roundId,
    now,
  );

  return { artistId, workId, roundId };
}

export function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

export function startTestServer(t, routes) {
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  return listenFree(server).then((port) => {
    t.after(() => {
      server.closeAllConnections?.();
      server.close();
    });
    return `http://127.0.0.1:${port}`;
  });
}
