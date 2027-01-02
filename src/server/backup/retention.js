// 日常/导入/恢复/迁移备份的独立保留策略与安全清理（seq 53/766）。
// 仅在清理超额 daily 时先验证最新一份 daily；通过 restore.js 唯一公开接口读取待恢复保护目标。
import fs from 'node:fs';
import path from 'node:path';
import { listBackups } from './list.js';
import { checkBackup } from './check.js';
import { readPendingRestoreFile } from './restore.js';

const IMPORT_KEEP = 5;
// 问题：7 份日备加中断残留的 .part-/.partial 文件会迅速占满磁盘；改为仅保留 1 份日备并清理超时残留
export const STALE_PARTIAL_AGE_MS = 60 * 60 * 1000;

function isPartialArtifact(name) {
  return name.startsWith('.part-') || name.endsWith('.partial');
}

export function pruneStalePartials({
  backupDir,
  stalePartialAgeMs = STALE_PARTIAL_AGE_MS,
  now = Date.now,
  fsOps = fs,
}) {
  if (!backupDir || !fsOps.existsSync(backupDir)) return 0;
  const cutoff = (typeof now === 'function' ? now() : now) - stalePartialAgeMs;
  let removed = 0;
  let entries;
  try {
    entries = fsOps.readdirSync(backupDir);
  } catch {
    return 0;
  }
  for (const name of entries) {
    if (!isPartialArtifact(name)) continue;
    const full = path.join(backupDir, name);
    let stat;
    try {
      stat = fsOps.statSync(full);
    } catch {
      continue;
    }
    if (!stat.isFile() || stat.mtimeMs > cutoff) continue;
    try {
      fsOps.unlinkSync(full);
      removed += 1;
    } catch (err) {
      if (!['EBUSY', 'EPERM', 'EACCES', 'ENOENT'].includes(err.code)) throw err;
    }
  }
  return removed;
}

function tryRemove(file, protectedFile, fsOps) {
  if (protectedFile && path.resolve(file) === protectedFile) return;
  try {
    fsOps.unlinkSync(file);
  } catch (err) {
    if (['EBUSY', 'EPERM', 'EACCES', 'ENOENT'].includes(err.code)) return;
    throw err;
  }
}

function keepImports(items, importKeep, protectedFile, fsOps) {
  const imports = items.filter(item => item.kind === 'import');
  for (const snapshot of imports.slice(importKeep)) {
    tryRemove(snapshot.file, protectedFile, fsOps);
  }
}

export function pruneImportSnapshots({ backupDir, dataDir, fsOps = fs }) {
  const { items } = listBackups({ backupDir, fsOps });
  keepImports(items, IMPORT_KEEP, readPendingRestoreFile(dataDir, fsOps), fsOps);
}

export function pruneBackups({
  backupDir,
  dailyKeep = 1,
  importKeep = IMPORT_KEEP,
  stalePartialAgeMs = STALE_PARTIAL_AGE_MS,
  now = Date.now,
  dataDir = null,
  fsOps = fs,
}) {
  pruneStalePartials({ backupDir, stalePartialAgeMs, now, fsOps });
  const { items } = listBackups({ backupDir, fsOps });
  const protectedFile = readPendingRestoreFile(dataDir, fsOps);
  const dailies = items.filter((i) => i.kind === 'daily');
  if (dailies.length > dailyKeep && checkBackup({ file: dailies[0].file, fsOps }).ok) {
    for (const d of dailies.slice(dailyKeep)) {
      tryRemove(d.file, protectedFile, fsOps);
    }
  }

  keepImports(items, importKeep, protectedFile, fsOps);
}
