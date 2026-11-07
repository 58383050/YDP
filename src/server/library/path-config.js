// 图库根、备份目录派生、路径切换闸门（方案 §2.5；seq 578/579/580）。
// 库域内唯一持有 library_config 写语义的地方；repository.js 只做 SQL。
import fs from 'node:fs';
import path from 'node:path';
import { badRequest } from '../errors.js';

// 579：默认管理备份目录的唯一派生规则（随图库位置更新）。
function deriveBackupDir(root) {
  return path.join(path.dirname(root), `${path.basename(root)}_backup`);
}

function isDirectory(fsOps, target) {
  try {
    return fsOps.statSync(target).isDirectory();
  } catch (err) {
    if (['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes(err.code)) return false;
    throw err;
  }
}

export function createPathConfig({ repo, initialRoot, fsOps = fs }) {
  if (typeof initialRoot !== 'string' || initialRoot === '') throw badRequest('library_root_required');
  repo.ensureConfig(initialRoot, deriveBackupDir(initialRoot));

  // 580/590/591：下载与文件保存闸门态。M2 只维护状态与自动恢复；
  // 受影响的正式图片下载执行面在 B06，改名期间的保存闸门由 renamer 复用同一 gate。
  const pauses = new Set();
  const gateHistory = [];
  const gate = {
    pause(reason) { pauses.add(reason); gateHistory.push({ action: 'pause', reason }); },
    resume(reason) { pauses.delete(reason); gateHistory.push({ action: 'resume', reason }); },
    reasons() { return [...pauses].sort(); },
    isPaused() { return pauses.size > 0; },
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
      backupHistory: JSON.parse(c.backupHistory),
      pendingRoot: c.pendingRoot,
      migrationState: c.migrationState,
      paused: gate.isPaused(),
      pauseReasons: gate.reasons(),
      // 577：库路径不可访问时 scanner 读此字段冻结同步，不触发批量删除。
      pathAvailable: isDirectory(fsOps, c.libraryRoot),
    };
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
      history.push(c.backupDir);
      repo.setConfig({
        library_root: c.pendingRoot,
        backup_dir: deriveBackupDir(c.pendingRoot),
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
    gate,
    stageRoot,
    commitRoot,
  };
}
