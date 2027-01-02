import { migrateMatrix } from './similarity/matrix.js';
import fs from 'node:fs';
import { setImmediate as yieldTurn, setTimeout as delay } from 'node:timers/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openSnapshot } from './backend/index.js';
import { fileURLToPath } from 'node:url';
import { sourcePriorityDefaults } from './platform/source-priority-defaults.js';

const readerSettings = 'PRAGMA mmap_size = 2147418112; PRAGMA cache_size = -65536; PRAGMA temp_store = MEMORY';

const migrationsDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'db',
  'migrations',
);

export function openDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  try {
    // 780：WAL 并发读快照 + 忙等超时，保证备份不长时间阻塞后台写。
    db.exec('PRAGMA busy_timeout = 5000');
    if (dbPath !== ':memory:') {
      db.exec('PRAGMA journal_mode = WAL');
      db.exec('PRAGMA journal_size_limit = 67108864');
      db.exec('PRAGMA synchronous = NORMAL');
      db.exec(readerSettings);
    }
    return db;
  } catch (err) {
    try { db.close(); } catch { /* ignore */ }
    throw err;
  }
}

export function openReader(file) {
  return openSnapshot(file, readerSettings);
}

export function withReadSnapshot(db, read) {
  db.exec('BEGIN');
  try {
    return read();
  } finally {
    db.exec('ROLLBACK');
  }
}

export function getUserVersion(db) {
  return Number(db.prepare('PRAGMA user_version').get().user_version);
}

function listMigrationFiles() {
  return fs
    .readdirSync(migrationsDir)
    .filter((f) => /^\d{3}_[a-z_]+\.sql$/.test(f))
    .sort();
}

export function latestSchemaVersion() {
  const files = listMigrationFiles();
  return files.length ? Number(files[files.length - 1].slice(0, 3)) : 0;
}

export function hasPendingMigrations(db) {
  return getUserVersion(db) < latestSchemaVersion();
}

// 初始化或恢复来源种子。适配器由 009 定义，固定顺序由来源域定义。
function seedSourcePriorities(db) {
  const insert = db.prepare('INSERT OR IGNORE INTO source_priority (dimension, source, position) VALUES (?, ?, ?)');
  for (const [dimension, order] of Object.entries(sourcePriorityDefaults)) {
    order.forEach((source, position) => insert.run(dimension, source, position));
  }
}

export function ensurePlatformSeeds(db) {
  seedSourcePriorities(db);
  const sql = fs.readFileSync(path.join(migrationsDir, '009_platform.sql'), 'utf8');
  for (const stmt of sql.split(';')) {
    const trimmed = stmt.trim();
    if (/^INSERT\s+INTO\s+source_/i.test(trimmed)) {
      db.exec(trimmed.replace(/^INSERT\s+INTO/i, 'INSERT OR IGNORE INTO'));
    }
  }
}

// §6.1：全仓唯一的事务实现。深度 0 用 BEGIN IMMEDIATE/COMMIT/ROLLBACK，
// 嵌套用 SAVEPOINT/RELEASE/ROLLBACK TO；迁移与复合写入共用这一套边界。
const depth = new WeakMap();
export function withTransaction(db, fn) {
  const d = depth.get(db) ?? 0;
  if (d === 0) db.exec('BEGIN IMMEDIATE');
  else db.exec(`SAVEPOINT sp_${d}`);
  depth.set(db, d + 1);
  try {
    const result = fn();
    if (d === 0) db.exec('COMMIT');
    else db.exec(`RELEASE sp_${d}`);
    return result;
  } catch (err) {
    if (d === 0) db.exec('ROLLBACK');
    else db.exec(`ROLLBACK TO sp_${d}; RELEASE sp_${d}`);
    throw err;
  } finally {
    depth.set(db, d);
  }
}

// @state-holder One FIFO per live writer. Only synchronous database work belongs here.
const pending = new WeakMap();
// @state-holder A chain of awaited writes can empty the FIFO between receipts.
// Share the same foreground yield budget until the event loop runs again.
const slices = new WeakMap();
const batchLimit = 64;
// 问题：原 4ms 写时间片在 64 条批量准入事务下每次仅跑 1 个任务即耗尽挂起，导致高并发抓取时
// enqueueWrite 排队积压（postCatalog 排空慢、D 端口被顶满停派）；放宽至 16ms 兼顾批量写排空与单帧响应。
export const WRITE_SLICE_BUDGET_MS = 16;

async function writeSlice(db) {
  const current = slices.get(db);
  if (current) {
    if (current.left && performance.now() < current.until) return current;
    await current.end;
  }
  const slice = { left: batchLimit, until: performance.now() + WRITE_SLICE_BUDGET_MS };
  slice.end = yieldTurn().then(() => slices.delete(db));
  slices.set(db, slice);
  return slice;
}

export function enqueueWrite(db, write) {
  return enqueue(db, { write });
}

// VACUUM cannot run inside BEGIN. Give its worker an exclusive queue slot.
export function enqueueMaintenance(db, maintenance) {
  return enqueue(db, { maintenance });
}

function enqueue(db, operation) {
  const job = { ...operation, ...Promise.withResolvers() };
  const queue = pending.get(db);
  if (queue) queue.push(job);
  else {
    const first = [job];
    pending.set(db, first);
    // Collect synchronous submissions before starting the writer's time budget.
    queueMicrotask(() => drain(db, first));
  }
  return job.promise;
}

async function drain(db, queue) {
  while (queue.length) {
    const slice = await writeSlice(db);
    if (queue[0].maintenance) {
      const job = queue.shift();
      try {
        job.resolve(await job.maintenance());
      } catch (error) {
        job.reject(error);
      }
      continue;
    }
    let count = 1;
    while (count < slice.left && count < queue.length && !queue[count].maintenance) count++;
    const batch = queue.splice(0, count);
    try {
      await commitBatch(db, batch, queue, slice);
      for (const job of batch) {
        if (job.failed) job.reject(job.error);
        else job.resolve(job.value);
      }
    } catch (error) {
      for (const job of batch) job.reject(error);
    }
    slice.left -= batch.length;
  }
  pending.delete(db);
}

async function commitBatch(db, batch, queue, slice) {
  const timeout = db.prepare('PRAGMA busy_timeout').get().timeout;
  const deadline = performance.now() + timeout;
  for (let wait = 1;; wait = Math.min(wait * 2, 32)) {
    let entered = false;
    db.exec('PRAGMA busy_timeout = 0');
    try {
      withTransaction(db, () => {
        entered = true;
        for (const [index, job] of batch.entries()) {
          if (index && performance.now() >= slice.until) {
            queue.unshift(...batch.splice(index));
            break;
          }
          try {
            job.value = withTransaction(db, job.write);
          } catch (error) {
            if (!db.isTransaction) throw error;
            job.failed = true;
            job.error = error;
          }
        }
      });
      return;
    } catch (error) {
      // Only retry acquisition. Never replay a callback after a commit failure.
      if (entered || error.errcode !== 5 || performance.now() >= deadline) throw error;
    } finally {
      db.exec(`PRAGMA busy_timeout = ${timeout}`);
    }
    await delay(wait);
  }
}

export function migrate(db) {
  const current = getUserVersion(db);
  const files = listMigrationFiles();
  const maxVersion = files.length ? Number(files[files.length - 1].slice(0, 3)) : 0;
  // S10：库比代码新时 fail-fast，避免静默跳过缺列。
  if (current > maxVersion) {
    throw new Error(`database version ${current} is newer than code ${maxVersion}`);
  }
  for (const file of files) {
    const version = Number(file.slice(0, 3));
    if (version <= current) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    withTransaction(db, () => {
      db.exec(sql);
      if (file === '065_similarity_matrix.sql') migrateMatrix(db);
      if (file === '009_platform.sql') seedSourcePriorities(db);
      db.exec(`PRAGMA user_version = ${version}`);
    });
  }
  return getUserVersion(db);
}
