// B07 M1 备份域集成测试夹具（零 src/server/*.js 内部导入）。
// 模板库通过首次启动真实服务进程获得权威迁移结构，后续用例直接复制模板并按需启动 startServer。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { startServer } from '../../helpers/server-contract.mjs';

export const BACKUP_META_TABLE = '_backup_meta';

export const MANAGED_TABLES = Object.freeze([
  'artist', 'artist_name', 'account', 'binding_candidate', 'artist_selection', 'artist_fetch_scope',
  'society', 'society_account', 'society_relation', 'identity_event',
  'work', 'work_source', 'work_version', 'work_meta', 'work_attribution', 'work_participant',
  'review_item', 'review_decision', 'ai_proposal',
  'similarity_round', 'similarity_round_page', 'similarity_pair', 'similarity_cluster', 'similarity_cluster_member',
  'dpy_marker', 'dpy_computation', 'dpy_target', 'dpy_account_result',
  'artist_folder', 'local_file', 'library_repair',
  'crawl_round', 'crawl_work', 'crawl_participation', 'crawl_round_stat',
  'library_config', 'source_reminder_snooze', 'artist_new_site_ack',
]);

let templatePromise = null;

async function getTemplateDbFile() {
  if (!templatePromise) {
    templatePromise = (async () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-bkp-tpl-'));
      const ctx = await startServer(null, { dir, prefix: 'r275-bkp-tpl-' });
      const tpl = path.join(dir, 'template.db');
      try {
        const db = ctx.openDb();
        db.exec('DELETE FROM crawl_round; DELETE FROM library_config; PRAGMA wal_checkpoint(TRUNCATE)');
        db.close();
        await ctx.stop();
        fs.copyFileSync(ctx.dbFile, tpl);
      } catch (err) {
        await ctx.cleanup();
        throw err;
      }
      process.once('exit', () => {
        try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* ignore */ }
      });
      return tpl;
    })();
  }
  return templatePromise;
}

export async function createBackupEnv(t) {
  const tpl = await getTemplateDbFile();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b07-m1-'));
  const dataDir = path.join(dir, 'data');
  const libraryRoot = path.join(dir, 'library');
  const backupDir = path.join(dir, 'library_backup');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(libraryRoot, { recursive: true });
  fs.mkdirSync(backupDir, { recursive: true });
  const dbFile = path.join(dataDir, 'r275.db');
  fs.copyFileSync(tpl, dbFile);
  const db = new DatabaseSync(dbFile);
  db.exec('PRAGMA busy_timeout = 5000');
  const cleanups = [() => { try { db.close(); } catch { /* already closed */ } }];
  t.after(async () => {
    while (cleanups.length) {
      try { await cleanups.pop()(); } catch { /* ignore */ }
    }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  });
  return { dir, dataDir, libraryRoot, backupDir, dbFile, db, trackCleanup: (fn) => cleanups.push(fn) };
}

export function dayKeyOf(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function deriveBackupDir(libraryRoot) {
  const resolved = path.resolve(libraryRoot);
  return path.join(path.dirname(resolved), `${path.basename(resolved)}_backup`);
}

export function seedManagedData(db, { now = 1_700_000_000_000, suffix = 'a', libraryRoot = null, backupDir = null } = {}) {
  const libRoot = libraryRoot ?? `/tmp/lib-${suffix}`;
  const bkpDir = backupDir ?? `${libRoot}_backup`;
  db.prepare(
    "INSERT INTO library_config (id, library_root, backup_dir, backup_dir_source) VALUES (1, ?, ?, 'default') ON CONFLICT(id) DO NOTHING",
  ).run(libRoot, bkpDir);
  const artistId = Number(db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, 'current', 'manual')").run(
    artistId, `画师_${suffix}_${artistId}`,
  );
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name) VALUES (?, 'P', ?, ?)").run(
    artistId, `uid_${suffix}_${artistId}`, `账号_${suffix}`,
  );
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (?)').run(artistId);
  db.prepare('INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?)').run(artistId, `画师_${suffix}`);

  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
  db.prepare(
    "INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'P', ?, 'available', ?, ?)",
  ).run(workId, `pid_${suffix}_${workId}`, `https://example.invalid/${workId}`, now - 1000);
  db.prepare(
    "INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, created_at) VALUES (?, 'P', ?, '1000x1000', ?, 'p0', ?)",
  ).run(workId, `pid_${suffix}_${workId}`, `ck_${suffix}_${workId}`, now);
  db.prepare("INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, '[\"tag1\"]', 'P', ?)").run(
    workId, now,
  );
  db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned) VALUES (?, ?, 1, 1)').run(
    artistId, `画师_${suffix}/work_${workId}.jpg`,
  );
  db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)').run(
    artistId, 'P', workId, now,
  );

  const roundId = Number(db.prepare(
    "INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES (?, 'incremental', 'closed', ?, ?)",
  ).run(`batch_${suffix}_${now}_${workId}`, now - 5000, now).lastInsertRowid);
  db.prepare(
    "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, settlement, created_at) VALUES (?, 'P', ?, ?, 'released', 'settled', ?)",
  ).run(roundId, workId, artistId, now);
  db.prepare("INSERT INTO crawl_participation (batch_id, artist_id, source, first_at) VALUES (?, ?, 'P', ?)").run(
    `batch_${suffix}_${now}_${workId}`, artistId, now - 4000,
  );
  db.prepare("INSERT INTO crawl_round_stat (round_id, taken_at, snapshot_json) VALUES (?, ?, '{\"total\":1}')").run(
    roundId, now,
  );

  return { artistId, workId, roundId };
}

export function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

export async function waitForDailyBackup(ctx, { timeoutMs = 15000, minCount = 1 } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await ctx.request('GET', '/api/backup/list');
    if (res.status === 200) {
      const dailies = (res.body.items ?? []).filter((i) => i.kind === 'daily');
      if (dailies.length >= minCount) return dailies;
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`daily backup did not appear within ${timeoutMs}ms`);
}

export function buildOldSchemaBackup(file, targetVersion = 21) {
  const migDir = path.resolve(import.meta.dirname, '../../../src/server/db/migrations');
  const files = fs
    .readdirSync(migDir)
    .filter((f) => /^\d{3}_[a-z_]+\.sql$/.test(f))
    .sort()
    .filter((f) => Number(f.slice(0, 3)) <= targetVersion);
  const db = new DatabaseSync(file);
  try {
    for (const f of files) db.exec(fs.readFileSync(path.join(migDir, f), 'utf8'));
    db.exec(`PRAGMA user_version = ${targetVersion}`);
    db.exec(`CREATE TABLE ${BACKUP_META_TABLE} (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
    const st = db.prepare(`INSERT INTO ${BACKUP_META_TABLE} (key, value) VALUES (?, ?)`);
    st.run('format_version', '1');
    st.run('kind', 'manual');
    st.run('created_at', '1700000000000');
    st.run('schema_version', String(targetVersion));
    st.run('data_hash', `old_v${targetVersion}`);
  } finally {
    db.close();
  }
}

export function writeBackupMeta(file, { kind = 'manual', createdAt = Date.now(), schemaVersion = null, dataHash = '0'.repeat(64) } = {}) {
  const db = new DatabaseSync(file);
  try {
    const ver = schemaVersion ?? db.prepare('PRAGMA user_version').get().user_version;
    db.exec(`CREATE TABLE IF NOT EXISTS ${BACKUP_META_TABLE} (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
    const st = db.prepare(`INSERT INTO ${BACKUP_META_TABLE} (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value`);
    st.run('format_version', '1');
    st.run('kind', kind);
    st.run('created_at', String(createdAt));
    st.run('schema_version', String(ver));
    st.run('data_hash', dataHash);
  } finally {
    db.close();
  }
}
