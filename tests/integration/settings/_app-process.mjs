// 通用黑盒进程夹具（零 src/server/*.js 内部导入），封装 tests/helpers/server-contract.mjs。
import { startServer } from '../../helpers/server-contract.mjs';

export { startMockHttp, startServer, createSharedServer } from '../../helpers/server-contract.mjs';

export async function startApp(t, { prepare, env, args, prefix = 'r275-settings-' } = {}) {
  const ctx = await startServer(t, {
    prepare: prepare ? ({ libraryRoot, dataDir }) => prepare(libraryRoot, dataDir) : null,
    env,
    args,
    prefix,
  });
  let db = ctx.openDb();
  const originalRestart = ctx.restart;
  const restart = async (opts) => {
    await originalRestart(opts);
    db = ctx.openDb();
    return app;
  };
  const app = {
    dir: ctx.dataDir,
    dataDir: ctx.dataDir,
    libraryRoot: ctx.libraryRoot,
    dbFile: ctx.dbFile,
    get db() { return db; },
    get baseUrl() { return ctx.baseUrl; },
    get port() { return ctx.port; },
    request: ctx.request,
    rawRequest: ctx.rawRequest,
    openDb: ctx.openDb,
    openSse: ctx.openSse,
    restart,
    stop: ctx.stop,
    cleanup: ctx.cleanup,
  };
  return app;
}

export function createSharedApp(before, after, options = {}) {
  const { setup = null, ...serverOptions } = options;
  let instance = null;
  before(async () => {
    instance = await startApp(null, serverOptions);
    await setup?.(instance);
  });
  after(async () => {
    if (instance) await instance.cleanup();
    instance = null;
  });
  return () => {
    if (!instance) throw new Error('Shared app has not started yet');
    return instance;
  };
}

export function seedSource(db, source, { state = 'active', targetDomain = null } = {}) {
  for (const dimension of ['image', 'name']) {
    db.prepare(
      `INSERT INTO source_priority (dimension, source, position)
       SELECT ?, ?, COALESCE(MAX(position), -1) + 1 FROM source_priority WHERE dimension = ?
       ON CONFLICT (dimension, source) DO NOTHING`,
    ).run(dimension, source, dimension);
  }
  db.prepare(
    `INSERT INTO source_adapter (source, state, target_domain) VALUES (?, ?, ?)
     ON CONFLICT (source) DO UPDATE SET state = excluded.state, target_domain = excluded.target_domain`,
  ).run(source, state, targetDomain);
}

export function insertNameRow(db, artistId, name, source, kind = 'alias') {
  const existing = db.prepare('SELECT id FROM artist_name WHERE artist_id = ? AND name = ?').get(artistId, name);
  if (existing) return Number(existing.id);
  const res = db.prepare(
    'INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, ?, ?, ?, 0)',
  ).run(artistId, name, kind, source);
  return Number(res.lastInsertRowid);
}

export function seedArtist(db, { status = 'confirmed', selected = false, sourceNames = {}, currentName = null, currentSource = 'manual' } = {}) {
  const artistId = Number(db.prepare('INSERT INTO artist (source_names, status) VALUES (?, ?)').run('{}', status).lastInsertRowid);
  if (currentName !== null) {
    insertNameRow(db, artistId, currentName, currentSource, 'current');
  }
  const map = {};
  for (const [key, name] of Object.entries(sourceNames)) {
    map[key] = insertNameRow(db, artistId, name, key);
  }
  if (Object.keys(map).length > 0) {
    db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify(map), artistId);
  }
  if (selected) {
    db.prepare('INSERT OR IGNORE INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  }
  return artistId;
}

export function seedAccount(db, { artistId, platform, accountUid, displayName = '', status = 'active', bindingOrigin = 'manual' }) {
  return Number(db.prepare(
    `INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, first_full_done, binding_evidence)
     VALUES (?, ?, ?, ?, ?, ?, 0, '[]')`,
  ).run(artistId, platform, String(accountUid), displayName, status, bindingOrigin).lastInsertRowid);
}

export function seedReleasedWork(db, { artistId, sources, tags = null, metaSource = null, tagTypes = {} }) {
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
  const batchId = `seed-${workId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const roundId = Number(db.prepare(
    `INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES (?, 'incremental', 'closed', 1, 2)`,
  ).run(batchId).lastInsertRowid);
  for (const entry of sources) {
    const source = typeof entry === 'string' ? entry : entry.source;
    const sourcePid = typeof entry === 'string' ? `${source}-${workId}` : String(entry.sourcePid);
    const status = typeof entry === 'string' ? 'available' : (entry.status ?? 'available');
    db.prepare('INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, ?, ?, ?)').run(workId, source, sourcePid, status);
    db.prepare(
      'INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, ?, ?, NULL, 1)',
    ).run(workId, source, sourcePid);
    db.prepare(
      `INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at)
       VALUES (?, ?, ?, ?, 'released', 1, 'settled', 2)`,
    ).run(roundId, source, workId, artistId);
  }
  if (tags !== null && metaSource !== null) {
    db.prepare('INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, ?, 1)')
      .run(workId, JSON.stringify({ tags, types: tagTypes }), metaSource);
  }
  return workId;
}

export function snapshotPrefsAndOrders(db) {
  return {
    prefs: db.prepare('SELECT key, value FROM ui_pref ORDER BY key').all().map((r) => ({ key: r.key, value: r.value })),
    orders: db.prepare('SELECT dimension, source, position FROM source_priority ORDER BY dimension, position').all()
      .map((r) => ({ dimension: r.dimension, source: r.source, position: r.position })),
  };
}

export function restorePriorities(db, orders) {
  db.exec('DELETE FROM source_priority');
  const stmt = db.prepare('INSERT INTO source_priority (dimension, source, position) VALUES (?, ?, ?)');
  for (const row of orders) {
    stmt.run(row.dimension, row.source, row.position);
  }
}

export function clearPrefs(db) {
  db.exec('DELETE FROM ui_pref');
}
