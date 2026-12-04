// 日常/导入/恢复/迁移备份的独立保留策略与安全清理（seq 53/766）。
// 仅在清理超额 daily 时先验证最新一份 daily；通过 restore.js 唯一公开接口读取待恢复保护目标。
import fs from 'node:fs';
import path from 'node:path';
import { listBackups } from './list.js';
import { checkBackup } from './check.js';
import { readPendingRestoreFile } from './restore.js';

const IMPORT_KEEP = 5;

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
  dailyKeep = 7,
  importKeep = IMPORT_KEEP,
  dataDir = null,
  fsOps = fs,
}) {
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
