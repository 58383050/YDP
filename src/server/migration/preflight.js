// 迁移预检（seq 518/519/520）：问题＝「这一套目录现在能否安全迁到那个目标」。
// 核验路径关系、权限、容量、设备身份、源/目标文件与管理库索引关系；不移动、不覆盖、不删除
//（可写性沿用 path-config 的唯一探针写法：写入即删的空文件）。gallery 与 package 两根互相独立。
import fs from 'node:fs';
import path from 'node:path';
import { badRequest } from '../errors.js';
import { isDirectory, isWritableDirectory, pathsOverlap } from '../library/path-config.js';
import { contentKeyOfFile } from '../library/content-key.js';
import { diffTree } from './tree.js';

export const MIGRATION_ROOTS = Object.freeze(['gallery', 'package']);
const MODES = Object.freeze(['copy', 'manual']);

// 设备身份＝真实路径＋卷序号；盘符相同不代表同一卷。
export function identityOf(dir) {
  return { real: fs.realpathSync(dir), dev: fs.statSync(dir).dev };
}

export function rootPathOf(pathConfig, root) {
  return root === 'gallery' ? pathConfig.root() : pathConfig.status().packageRoot;
}

function existingAncestor(dir) {
  let current = dir;
  while (!fs.existsSync(current) && path.dirname(current) !== current) current = path.dirname(current);
  return current;
}

function readable(dir) {
  try {
    fs.readdirSync(dir);
    return true;
  } catch {
    return false;
  }
}

export function createPreflight({ pathConfig, libraryRepo, statfs = fs.promises.statfs }) {
  // 源可读时：管理库登记在盘的文件与画师目录必须真的在源里。
  function indexAgainstSource(source) {
    const missing = libraryRepo.listFolders()
      .filter((folder) => !isDirectory(fs, path.join(source, folder.rel_path)))
      .map((folder) => folder.rel_path);
    for (const file of libraryRepo.listAllFiles()) {
      if (file.present === 1 && !fs.existsSync(path.join(source, file.rel_path))) missing.push(file.rel_path);
    }
    return missing;
  }

  // 源已不在原处（用户在 Windows 里整体搬走）：只能凭管理库索引核对目标。
  // 搬走后的启动核查会把 present 置 0，故已拥有与在盘登记都必须在目标逐条命中。
  async function indexAgainstTarget(target) {
    const folders = libraryRepo.listFolders();
    const files = libraryRepo.listAllFiles().filter((file) => file.owned === 1 || file.present === 1);
    const missing = folders
      .filter((folder) => !isDirectory(fs, path.join(target, folder.rel_path)))
      .map((folder) => folder.rel_path);
    for (const file of files) {
      const abs = path.join(target, file.rel_path);
      if (!fs.existsSync(abs) || (file.contentKey != null && contentKeyOfFile(abs) !== file.contentKey)) {
        missing.push(file.rel_path);
      }
      await new Promise((resolve) => setImmediate(resolve));
    }
    return { missing, indexed: folders.length + files.length };
  }

  async function check({ root, mode, target } = {}) {
    if (!MIGRATION_ROOTS.includes(root) || !MODES.includes(mode)) throw badRequest('migration_invalid_request');
    if (typeof target !== 'string' || !path.isAbsolute(target.trim())) throw badRequest('migration_target_required');
    const resolved = path.resolve(target.trim());
    const source = rootPathOf(pathConfig, root);
    const risks = [];
    const risk = (code, detail) => risks.push({ code, detail });
    const sourceAvailable = source !== '' && isDirectory(fs, source);
    const targetExists = isDirectory(fs, resolved);
    const checks = { path: true, permissions: true, space: null, files: null, index: null, conflicts: [] };
    const result = () => ({
      root, mode, source, target: resolved, sourceAvailable, ok: risks.length === 0, checks, risks,
    });

    for (const configured of MIGRATION_ROOTS.map((name) => rootPathOf(pathConfig, name))) {
      if (configured !== '' && pathsOverlap(configured, resolved)) {
        risk('migration_target_inside_source', configured);
      }
    }
    if (source === '') risk('migration_source_unavailable', '该目录尚未配置');
    else if (!sourceAvailable && mode === 'copy') risk('migration_source_unavailable', source);
    if (!targetExists && (mode === 'manual' || fs.existsSync(resolved))) {
      risk('migration_target_unavailable', resolved);
    }
    checks.path = risks.length === 0;
    if (!checks.path) return result();

    const writableBase = existingAncestor(resolved);
    if (sourceAvailable && !readable(source)) risk('migration_permission_denied', source);
    if (!isWritableDirectory(fs, writableBase)) risk('migration_permission_denied', writableBase);
    checks.permissions = risks.length === 0;
    if (!checks.permissions) return result();

    if (sourceAvailable) {
      const diff = await diffTree(source, resolved);
      const bytes = diff.absent.reduce((sum, file) => sum + file.size, 0);
      checks.files = { total: diff.total, identical: diff.identical, pending: diff.absent.length, bytes };
      checks.conflicts = diff.different;
      if (diff.different.length > 0) risk('migration_conflict', diff.different[0]);
      if (mode === 'manual' && (diff.absent.length > 0 || diff.missingDirs.length > 0)) {
        risk('migration_target_incomplete', diff.absent[0]?.rel ?? diff.missingDirs[0]);
      }
      if (mode === 'copy') {
        const disk = await statfs(writableBase);
        checks.space = { needed: bytes, available: disk.bavail * disk.bsize };
        if (checks.space.available < bytes) risk('migration_no_space', writableBase);
      }
      if (root === 'gallery') {
        const missing = indexAgainstSource(source);
        checks.index = { missing: missing.length };
        if (missing.length > 0) risk('migration_index_mismatch', missing[0]);
      }
    } else if (root === 'gallery') {
      const { missing, indexed } = await indexAgainstTarget(resolved);
      checks.index = { missing: missing.length };
      if (indexed === 0) risk('migration_source_unavailable', source);
      if (missing.length > 0) risk('migration_index_mismatch', missing[0]);
    } else {
      // 包目录没有管理库索引：源不可读就无从核对完整性。
      risk('migration_source_unavailable', source);
    }
    return result();
  }

  return { check };
}
