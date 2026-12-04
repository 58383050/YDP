// 迁移预检（seq 518/519/520）：问题＝「这一套目录现在能否安全迁到那个目标」。
// 核验路径关系、权限、容量、设备身份、源/目标文件与管理库索引关系；不移动、不覆盖、不删除
//（可写性沿用 path-config 的唯一探针写法：写入即删的空文件）。gallery 与 package 两根互相独立。
import fs from 'node:fs';
import path from 'node:path';
import { badRequest } from '../errors.js';
import { existingAncestor, isDirectory, isWritableDirectory, pathsOverlap } from '../library/path-config.js';
import { contentKeyOfFile } from '../library/content-key.js';
import { isFile } from '../library/presence.js';
import { diffTree, entryWithin } from './tree.js';

const MIGRATION_ROOTS = Object.freeze(['gallery', 'package']);
const MODES = Object.freeze(['copy', 'manual']);

// 设备身份＝真实路径＋卷序号；盘符相同不代表同一卷。
export function identityOf(dir) {
  return { real: fs.realpathSync(dir), dev: fs.statSync(dir).dev };
}

export function rootPathOf(pathConfig, root) {
  return root === 'gallery' ? pathConfig.root() : pathConfig.packageRoot();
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
      if (file.present === 1 && !isFile(fs, path.join(source, file.rel_path))) missing.push(file.rel_path);
    }
    return missing;
  }

  // 源已不在原处（用户在 Windows 里整体搬走）：只能凭管理库索引核对目标。
  // 无从与源比对时从严：已拥有与在盘登记都必须在目标逐条命中实际文件，有内容键的还须一致。
  async function indexAgainstTarget(target) {
    const folders = libraryRepo.listFolders();
    const files = libraryRepo.listAllFiles().filter((file) => file.owned === 1 || file.present === 1);
    // 登记项须实打实位于目标目录内：经联接借到别处（另一根或库外）的内容不作切换依据。
    const missing = folders
      .filter((folder) => !entryWithin(target, folder.rel_path)?.isDirectory())
      .map((folder) => folder.rel_path);
    const matched = [];
    for (const file of files) {
      const hit = entryWithin(target, file.rel_path)?.isFile()
        && (file.contentKey == null || contentKeyOfFile(path.join(target, file.rel_path)) === file.contentKey);
      (hit ? matched : missing).push(file.rel_path);
      await new Promise((resolve) => setImmediate(resolve));
    }
    return { missing, matched, indexed: folders.length + files.length };
  }

  // report＝核查结果；files＝本次在目标里逐个核实过内容的相对路径。
  async function inspect({ root, mode, target } = {}) {
    if (!MIGRATION_ROOTS.includes(root) || !MODES.includes(mode)) throw badRequest('migration_invalid_request');
    if (typeof target !== 'string' || !path.isAbsolute(target.trim())) throw badRequest('migration_target_required');
    const resolved = path.resolve(target.trim());
    // 本次核查依赖的两根当前配置一次取定，随结果给出：结果只对这组配置有效。
    const configured = Object.fromEntries(MIGRATION_ROOTS.map((name) => [name, rootPathOf(pathConfig, name)]));
    const source = configured[root];
    const risks = [];
    const risk = (code, detail) => risks.push({ code, detail });
    const sourceAvailable = source !== '' && isDirectory(fs, source);
    const targetExists = isDirectory(fs, resolved);
    const checks = { path: true, permissions: true, space: null, files: null, index: null, conflicts: [] };
    let files = [];
    const result = () => ({
      report: { root, mode, configured, target: resolved, sourceAvailable, ok: risks.length === 0, checks, risks },
      files,
    });

    // 重叠按实体位置判定：目标不得与任一已配置根重叠，两根本身也不得经联接指到一处。
    for (const [name, dir] of Object.entries(configured)) {
      if (dir === '') continue;
      if (pathsOverlap(dir, resolved)) risk('migration_target_inside_source', dir);
      if (name !== root && source !== '' && pathsOverlap(dir, source)) risk('migration_roots_overlap', dir);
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
      files = diff.identical;
      checks.files = { total: diff.total, identical: files.length, pending: diff.absent.length };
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
      const { missing, matched, indexed } = await indexAgainstTarget(resolved);
      files = matched;
      checks.index = { missing: missing.length };
      if (indexed === 0) risk('migration_source_unavailable', source);
      if (missing.length > 0) risk('migration_index_mismatch', missing[0]);
    } else {
      // 包目录没有管理库索引：源不可读就无从核对完整性。
      risk('migration_source_unavailable', source);
    }
    return result();
  }

  const check = async (request) => (await inspect(request)).report;
  return { check, inspect };
}
