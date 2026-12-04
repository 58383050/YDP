// 图库根、备份目录派生、路径切换闸门（方案 §2.5；seq 578/579/580/769）。
// 库域内唯一持有 library_config 写语义的地方；repository.js 只做 SQL。
import fs from 'node:fs';
import path from 'node:path';
import { badRequest, conflict } from '../errors.js';
import { deriveBackupDir } from './backup-dir.js';

// 4-6：闸门历史只服务测试读面（renamer-core.test.js），保留 200 条足够分析且不无界增长。
const MAX_HISTORY = 200;

// 路径上最近的已存在项（含自身）。
export function existingAncestor(target) {
  let current = path.resolve(target);
  while (!fs.existsSync(current) && path.dirname(current) !== current) current = path.dirname(current);
  return current;
}

// 实体位置：已存在部分按文件系统真实路径解析（目录联接/符号链接/短名归一），尚不存在的尾段原样接上。
function physicalPathOf(target) {
  const resolved = path.resolve(target);
  const base = existingAncestor(resolved);
  const real = fs.existsSync(base) ? fs.realpathSync.native(base) : base;
  return path.join(real, path.relative(base, resolved));
}

// 两个目录实体上相同或互为父子（按实体位置而非路径拼写判定）。
export function pathsOverlap(a, b) {
  const [x, y] = [physicalPathOf(a), physicalPathOf(b)];
  const inside = (parent, child) => {
    const rel = path.relative(parent, child);
    return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
  };
  return inside(x, y) || inside(y, x);
}

// 只迁包目录时持有：挡住会改写包根的改名/合并，不扣住图库的正式图片保存。
export const PACKAGE_HOLD = 'migration:package';

export function pathUnavailable(err) {
  if (['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes(err.code)) return false;
  throw err;
}

export function isDirectory(fsOps, target) {
  try {
    return fsOps.statSync(target).isDirectory();
  } catch (err) {
    return pathUnavailable(err);
  }
}

export function isWritableDirectory(fsOps, target) {
  if (!isDirectory(fsOps, target)) return false;
  const probe = path.join(target, `.r275-dir-probe-${process.pid}`);
  try {
    fsOps.writeFileSync(probe, '');
    fsOps.rmSync(probe, { force: true });
    return true;
  } catch {
    return false;
  }
}

export function createPathConfig({ repo, initialRoot, fsOps = fs }) {
  if (typeof initialRoot !== 'string' || initialRoot === '') throw badRequest('library_root_required');
  repo.ensureConfig(initialRoot, deriveBackupDir(initialRoot));

  // 580/590/591：下载与文件保存闸门态。M2 只维护状态与自动恢复；
  // 受影响的正式图片下载执行面在 B06，改名期间的保存闸门由 renamer 复用同一 gate。
  const pauses = new Set();
  const gateHistory = [];
  function record(action, reason) {
    gateHistory.push({ action, reason });
    if (gateHistory.length > MAX_HISTORY) gateHistory.shift();
  }
  const gate = {
    pause(reason) { pauses.add(reason); record('pause', reason); },
    resume(reason) { pauses.delete(reason); record('resume', reason); },
    reasons() { return [...pauses].sort(); },
    // 正式图片保存是否暂停。
    isPaused() { return [...pauses].some((reason) => reason !== PACKAGE_HOLD); },
    // 519/GM-173：迁移期间受影响的写动作如实拒绝，不排队、不假报成功。
    // 图库写入只受图库迁移影响；改名/合并同时改写两根，任一根在迁移都拒绝。
    assertNotMigrating() { if (pauses.has('migration')) throw conflict('file_save_paused'); },
    assertRenameAllowed() {
      if (pauses.has('migration') || pauses.has(PACKAGE_HOLD)) throw conflict('file_save_paused');
    },
    history() { return gateHistory.map((h) => ({ ...h })); },
  };

  function snapshot() {
    return { folders: repo.countFolders(), files: repo.countFiles() };
  }

  function status() {
    const c = repo.getConfig();
    return {
      root: c.libraryRoot,
      backupDir: c.backupDir,
      backupDirSource: c.backupDirSource ?? 'default',
      backupHistory: JSON.parse(c.backupHistory),
      packageRoot: c.packageRoot,
      pendingRoot: c.pendingRoot,
      migrationState: c.migrationState,
      paused: gate.isPaused(),
      pauseReasons: gate.reasons(),
      // 577：库路径不可访问时 scanner 读此字段冻结同步，不触发批量删除。
      pathAvailable: isDirectory(fsOps, c.libraryRoot),
    };
  }

  // 769：设置自定义备份目录（必须存在且可写）；迁移后保留。
  function setBackupDir(dir) {
    if (typeof dir !== 'string' || dir.trim() === '') throw badRequest('backup_dir_required');
    const resolved = path.resolve(dir.trim());
    if (!isWritableDirectory(fsOps, resolved)) throw badRequest('backup_dir_unavailable');
    const c = repo.getConfig();
    const history = JSON.parse(c.backupHistory);
    if (c.backupDir && c.backupDir !== resolved && !history.includes(c.backupDir)) {
      history.push(c.backupDir);
    }
    repo.setConfig({
      backup_dir: resolved,
      backup_dir_source: 'custom',
      backup_history: JSON.stringify(history),
    });
    return status();
  }

  // 769：重置回默认同级备份目录。
  function resetBackupDir() {
    const c = repo.getConfig();
    const nextDir = deriveBackupDir(c.libraryRoot);
    const history = JSON.parse(c.backupHistory);
    if (c.backupDir && c.backupDir !== nextDir && !history.includes(c.backupDir)) {
      history.push(c.backupDir);
    }
    repo.setConfig({
      backup_dir: nextDir,
      backup_dir_source: 'default',
      backup_history: JSON.stringify(history),
    });
    return status();
  }

  // 519：可选第二根（包目录）。只存路径；空串＝未配置；与图库根不得相同或互相嵌套，
  // 否则迁移一套会顺带搬动另一套。
  function setPackageRoot(dir) {
    if (typeof dir !== 'string') throw badRequest('package_root_required');
    const resolved = dir.trim() === '' ? '' : path.resolve(dir.trim());
    if (resolved !== '') {
      if (!isDirectory(fsOps, resolved)) throw badRequest('package_root_unavailable');
      if (pathsOverlap(resolved, repo.getConfig().libraryRoot)) throw badRequest('package_root_overlaps_gallery');
    }
    repo.setConfig({ package_root: resolved });
    return status();
  }

  // 578 [选择](12)：先暂存新目录关联，此时受影响的下载暂停。
  function stageRoot(newRoot) {
    if (typeof newRoot !== 'string' || newRoot.trim() === '') throw badRequest('library_root_required');
    repo.setConfig({ pending_root: newRoot, migration_state: 'staging' });
    gate.pause('switch');
    return status();
  }

  // 578 [选择](12)：失败撤销未提交变更、把本迁移标记为未完成，维持提交前有效路径。
  function failRoot() {
    repo.setConfig({ pending_root: '', migration_state: 'incomplete' });
    gate.resume('switch');
    return status();
  }

  // 578 [选择](12)：验证配置与画师数据完整后一次提交切换；失败走 failRoot。
  function commitRoot() {
    const c = repo.getConfig();
    if (c.migrationState !== 'staging' || c.pendingRoot === '') throw badRequest('no_staged_migration');
    if (!isDirectory(fsOps, c.pendingRoot)) return failRoot();
    const before = snapshot();
    repo.transaction(() => {
      const history = JSON.parse(c.backupHistory);
      const isCustom = c.backupDirSource === 'custom';
      const nextBackupDir = isCustom ? c.backupDir : deriveBackupDir(c.pendingRoot);
      if (!isCustom && c.backupDir && !history.includes(c.backupDir)) {
        history.push(c.backupDir);
      }
      repo.setConfig({
        library_root: c.pendingRoot,
        backup_dir: nextBackupDir,
        pending_root: '',
        migration_state: 'idle',
        backup_history: JSON.stringify(history),
      });
    });
    const after = snapshot();
    if (JSON.stringify(before) !== JSON.stringify(after)) return failRoot();
    gate.resume('switch');
    return status();
  }

  return {
    status,
    root: () => repo.getConfig().libraryRoot,
    packageRoot: () => repo.getConfig().packageRoot,
    gate,
    stageRoot,
    commitRoot,
    setBackupDir,
    resetBackupDir,
    setPackageRoot,
  };
}
