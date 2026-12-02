// 待恢复 marker 的校验、写盘与下次启动替换（seq 773/781）：
// 绝不在运行中替换活库；先写 dataDir/pending-restore.json，下次启动在 staging 完成整理校验后再原子替换主库。
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ensurePlatformSeeds, migrate } from '../db.js';
import { BACKUP_META_TABLE, formatBackupFilename } from './format.js';
import { checkBackup } from './check.js';
import { createBackup } from './create.js';

// @state-holder dataDir/pending-restore.json 待恢复请求持久化载体
function pendingMarkerPath(dataDir) {
  return path.join(dataDir, 'pending-restore.json');
}

export function readPendingRestore(dataDir, fsOps = fs) {
  if (!dataDir) return null;
  const markerPath = pendingMarkerPath(dataDir);
  try {
    if (!fsOps.existsSync(markerPath)) return null;
    const data = JSON.parse(fsOps.readFileSync(markerPath, 'utf8'));
    return typeof data?.file === 'string' && data.file
      ? { file: path.resolve(data.file), requestedAt: data.requestedAt }
      : null;
  } catch {
    return null;
  }
}

export function readPendingRestoreFile(dataDir, fsOps = fs) {
  return readPendingRestore(dataDir, fsOps)?.file ?? null;
}

export function requestRestore({ file, dataDir, source = 'backup_panel', now = Date.now, fsOps = fs }) {
  if (typeof file !== 'string' || file.trim() === '') {
    throw Object.assign(new Error('restore_invalid'), { status: 400, code: 'restore_invalid' });
  }
  const resolved = path.resolve(file.trim());
  if (!fsOps.existsSync(resolved)) {
    throw Object.assign(new Error('backup_not_found'), { status: 404, code: 'backup_not_found' });
  }
  const markerFile = pendingMarkerPath(dataDir);
  if (fsOps.existsSync(markerFile)) {
    throw Object.assign(new Error('restore_pending_exists'), { status: 409, code: 'restore_pending_exists' });
  }
  const checked = checkBackup({ file: resolved, fsOps });
  if (!checked.ok) {
    throw Object.assign(new Error('restore_invalid'), {
      status: 400,
      code: 'restore_invalid',
      payload: { error: 'restore_invalid', problems: checked.problems },
    });
  }
  fsOps.mkdirSync(dataDir, { recursive: true });
  const part = `${markerFile}.part-${process.pid}`;
  fsOps.writeFileSync(part, JSON.stringify({ file: resolved, requestedAt: now(), source }, null, 2));
  fsOps.renameSync(part, markerFile);
  return { ok: true, pending: true, restartRequired: true, file: resolved };
}

function isLiveDatabaseHealthy(dbFile) {
  let liveDb = null;
  try {
    liveDb = new DatabaseSync(dbFile, { readOnly: true });
    const qc = liveDb.prepare('PRAGMA quick_check').all();
    return qc.length === 1 && qc[0].quick_check === 'ok';
  } catch (err) {
    // SQLITE_CORRUPT / SQLITE_NOTADB（含扩展错误码）。
    if ([11, 26].includes(err.errcode & 0xff)) return false;
    throw err;
  } finally {
    liveDb?.close();
  }
}

function saveSafetyBackup({ dbFile, backupDir, ts, fsOps }) {
  if (!fsOps.existsSync(dbFile)) return { safetyFile: null, savedWal: null };
  if (isLiveDatabaseHealthy(dbFile)) {
    settleLiveJournal(dbFile, fsOps);
    const liveDb = new DatabaseSync(dbFile, { readOnly: true });
    try {
      const { file } = createBackup({ db: liveDb, backupDir, kind: 'restore', now: () => ts, fsOps });
      return { safetyFile: file, savedWal: null };
    } finally {
      liveDb.close();
    }
  }
  fsOps.mkdirSync(backupDir, { recursive: true });
  const safetyFile = path.join(backupDir, formatBackupFilename({ kind: 'restore', now: ts }));
  fsOps.copyFileSync(dbFile, safetyFile);
  const wal = `${dbFile}-wal`;
  const savedWal = fsOps.existsSync(wal) ? `${safetyFile}-wal` : null;
  if (savedWal) fsOps.copyFileSync(wal, savedWal);
  return { safetyFile, savedWal };
}

function finalizeRestoredStage(stageFile) {
  const db = new DatabaseSync(stageFile);
  try {
    migrate(db);
    db.exec(`DROP TABLE IF EXISTS ${BACKUP_META_TABLE}`);
    // 排除的本机种子表为空时补齐 009 默认种子，保证恢复库立即可用。
    const prioCount = db.prepare('SELECT COUNT(*) AS n FROM source_priority').get().n;
    const adapterCount = db.prepare('SELECT COUNT(*) AS n FROM source_adapter').get().n;
    if (prioCount === 0 || adapterCount === 0) {
      ensurePlatformSeeds(db);
    }
    const qc = db.prepare('PRAGMA quick_check').all();
    if (qc.length !== 1 || qc[0].quick_check !== 'ok') {
      throw new Error('stage_quick_check_failed');
    }
    db.exec('PRAGMA journal_mode = DELETE');
  } finally {
    db.close();
  }
}

function settleLiveJournal(dbFile, fsOps) {
  if (!fsOps.existsSync(`${dbFile}-wal`)) return;
  const live = new DatabaseSync(dbFile);
  try {
    // SQLite 先合并已提交的 WAL，再退出 WAL 模式并清理 sidecar。
    const mode = live.prepare('PRAGMA journal_mode = DELETE').get().journal_mode;
    if (mode !== 'delete') throw new Error('restore_live_journal_busy');
  } finally {
    live.close();
  }
}

export function applyPendingRestore({ dataDir, dbFile, backupDir, now = Date.now, fsOps = fs }) {
  const markerFile = pendingMarkerPath(dataDir);
  if (!fsOps.existsSync(markerFile)) {
    return { restored: false, from: null, safetyFile: null };
  }
  const targetBackup = readPendingRestoreFile(dataDir, fsOps);
  // 启动时一次性消费请求，失败后由用户重新选择。
  fsOps.rmSync(markerFile, { force: true });
  if (!targetBackup || !fsOps.existsSync(targetBackup)) {
    throw Object.assign(new Error('restore_invalid'), {
      code: 'restore_invalid',
      problems: [{ code: 'file_not_found', detail: targetBackup ?? '' }],
    });
  }

  const ts = typeof now === 'function' ? now() : now;
  const stageFile = `${dbFile}.restore-part-${process.pid}`;
  try {
    fsOps.mkdirSync(path.dirname(dbFile), { recursive: true });
    fsOps.copyFileSync(targetBackup, stageFile);
    const checked = checkBackup({ file: stageFile, fsOps });
    if (!checked.ok) {
      throw Object.assign(new Error('restore_invalid'), { code: 'restore_invalid', problems: checked.problems });
    }
    finalizeRestoredStage(stageFile);
    const { safetyFile, savedWal } = saveSafetyBackup({ dbFile, backupDir, ts, fsOps });
    if (savedWal) {
      // SHM 是可重建索引。移开损坏库 WAL，防止它被替换后的库读取。
      fsOps.rmSync(`${dbFile}-shm`, { force: true });
      fsOps.rmSync(`${dbFile}-wal`);
    }
    try {
      fsOps.renameSync(stageFile, dbFile);
    } catch (err) {
      if (savedWal) fsOps.copyFileSync(savedWal, `${dbFile}-wal`);
      throw err;
    }
    return { restored: true, from: targetBackup, safetyFile };
  } catch (err) {
    try { fsOps.rmSync(stageFile, { force: true }); } catch { /* ignore */ }
    if (err.code === 'restore_invalid') throw err;
    throw Object.assign(new Error('restore_copy_failed'), { code: 'restore_copy_failed', cause: err });
  }
}
