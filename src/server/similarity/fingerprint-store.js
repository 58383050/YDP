import { openDatabase } from '../db.js';

export const FINGERPRINT_SCHEMA_VERSION = 'gm085-legacy-similarity-v1';
export const FINGERPRINT_BYTES = 2072;
export const DEFAULT_FINGERPRINT_BATCH_SIZE = 64;
export const DEFAULT_FINGERPRINT_FLUSH_MS = 200;

export const FINGERPRINT_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS cover_fingerprint (
  sha256 TEXT PRIMARY KEY,
  schema_version TEXT NOT NULL,
  fp BLOB NOT NULL,
  mean REAL NOT NULL,
  variance REAL NOT NULL
);
`;

export function createFingerprintStore(
  dbOrPath,
  { batchSize = DEFAULT_FINGERPRINT_BATCH_SIZE, flushMs = DEFAULT_FINGERPRINT_FLUSH_MS } = {},
) {
  const owned = typeof dbOrPath === 'string';
  const db = owned ? openDatabase(dbOrPath) : dbOrPath;
  db.exec(FINGERPRINT_TABLE_SQL);
  const selectStmt = db.prepare(
    'SELECT fp, mean, variance FROM cover_fingerprint WHERE sha256 = ? AND schema_version = ?',
  );
  const insertStmt = db.prepare(
    'INSERT OR IGNORE INTO cover_fingerprint (sha256, schema_version, fp, mean, variance) VALUES (?, ?, ?, ?, ?)',
  );
  const pending = new Map();
  let timer = null;
  let closed = false;

  function clearTimer() {
    if (timer == null) return;
    clearTimeout(timer);
    timer = null;
  }

  function flush() {
    clearTimer();
    if (closed || pending.size === 0) return 0;
    const batch = [...pending.entries()];
    pending.clear();
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const [sha256, value] of batch) {
        insertStmt.run(sha256, FINGERPRINT_SCHEMA_VERSION, value.data, value.mean, value.variance);
      }
      db.exec('COMMIT');
      return batch.length;
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch { /* ignore */ }
      throw err;
    }
  }

  function scheduleFlush() {
    if (timer != null || closed) return;
    timer = setTimeout(() => {
      timer = null;
      try { flush(); } catch { /* ignore transient cache flush error */ }
    }, flushMs);
    timer.unref?.();
  }

  return {
    get(sha256) {
      if (closed || typeof sha256 !== 'string' || !sha256) return null;
      const buffered = pending.get(sha256);
      if (buffered) return buffered;
      const row = selectStmt.get(sha256, FINGERPRINT_SCHEMA_VERSION);
      if (!row || !row.fp || row.fp.byteLength !== FINGERPRINT_BYTES) return null;
      return { data: Buffer.from(row.fp), mean: row.mean, variance: row.variance };
    },
    put(sha256, value) {
      if (closed || typeof sha256 !== 'string' || !sha256) return;
      if (!value?.data || value.data.byteLength !== FINGERPRINT_BYTES) return;
      if (!Number.isFinite(value.mean) || !Number.isFinite(value.variance)) return;
      pending.set(sha256, { data: Buffer.from(value.data), mean: value.mean, variance: value.variance });
      if (pending.size >= batchSize) flush();
      else scheduleFlush();
    },
    flush,
    close() {
      if (closed) return;
      try { flush(); } catch { /* ignore */ }
      closed = true;
      clearTimer();
      if (owned) db.close();
    },
  };
}
