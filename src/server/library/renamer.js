// 改名、合并、失败分支（方案 §2.5；seq 565/567/589/590/591/593）。
// notes[4]：本地改名（目录名＋图片名＋路径同步）在 565/566/567/589/590/591/592/593 共用一个实现点。
// 标准名由调用方传入（身份域标准名的唯一权威实现是 identity/names.js，本域不改写身份表）。
import fs from 'node:fs';
import path from 'node:path';
import { badRequest } from '../errors.js';
import { listSubdirs } from './directory.js';
import { UndoFailure, applyOperation, undoOperations } from './rename-undo.js';
import { planPackageLink } from './package-link.js';
import { groupsOf, groupDir, filePlan, planSource } from './rename-plan.js';
import { replaceArtistName, toFolderName, rel } from './naming.js';

// [选择] notes[3](5)：改名失败重试取内置有界重试，不暴露为用户可配。
const MAX_RENAME_RETRIES = 3;

function fileNamesIn(fsOps, dir) {
  return new Set(
    fsOps.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name),
  );
}

export function createRenamer({
  repo,
  pathConfig,
  fsOps = fs,
  schedule = (fn) => setTimeout(fn, 0),
  tagFactsForSource = () => null,
}) {
  let pendingRename = null;

  function root() {
    return pathConfig.root();
  }

  function runBackgroundRetry() {
    try {
      return retryPendingRename();
    } catch (err) {
      pendingRename = { ...pendingRename, failed: true, error: err.message };
    }
  }

  function doRename({
    artistId, folderRelPath, newFolderName, standardName, oldNames, operations = [], commitDb = true,
    replayLog = true,
  }) {
    const oldDir = path.join(root(), folderRelPath);
    const newDir = path.join(root(), newFolderName);
    if (newFolderName !== folderRelPath && fsOps.existsSync(newDir)) throw new Error('target_folder_exists');
    try {
      const groups = groupsOf(fsOps, oldDir);
      const galleryMoves = planSource(fsOps, oldDir, { standardName, oldNames, tagFactsForSource }).map((p) => ({
        from: path.join(groupDir(oldDir, p.group), p.from),
        to: path.join(groupDir(newDir, p.group), p.to),
        oldRel: rel(folderRelPath, p.group, p.from),
        newRel: rel(newFolderName, p.group, p.to),
      }));
      const renamePackageFiles = new Map();
      for (const move of galleryMoves.filter((item) => !item.oldRel.endsWith('.rot'))) {
        const oldRelative = path.posix.relative(folderRelPath, move.oldRel).replace(/\\/g, '/');
        const newRelative = path.posix.relative(newFolderName, move.newRel).replace(/\\/g, '/');
        for (const ext of ['.mpkg', '.bin']) {
          renamePackageFiles.set(oldRelative.replace(/\.[^.]+$/, '') + ext, path.posix.basename(newRelative).replace(/\.[^.]+$/, '') + ext);
        }
      }
      if (newFolderName === folderRelPath) {
        if (galleryMoves.every((move) => move.oldRel === move.newRel)) {
          return { renamed: false, files: 0, from: folderRelPath, to: newFolderName, operations };
        }
        for (const move of galleryMoves) applyOperation(fsOps, operations, { ...move, kind: 'move' });
        const packageRoot = pathConfig.packageRoot();
        if (packageRoot) {
          for (const move of galleryMoves) {
            const oldBase = path.join(packageRoot, path.parse(move.oldRel).dir, path.parse(move.oldRel).name);
            const newBase = path.join(packageRoot, path.parse(move.newRel).dir, path.parse(move.newRel).name);
            for (const ext of ['.mpkg', '.bin']) {
              const from = oldBase + ext;
              if (fsOps.existsSync(from)) applyOperation(fsOps, operations, {
                from, to: newBase + ext, kind: 'move',
              });
            }
          }
        }
        repo.setFolderRelPath(artistId, newFolderName);
        for (const move of galleryMoves) {
          const f = repo.getFile(artistId, move.oldRel);
          if (f) repo.setFileRelPath(f.id, move.newRel);
        }
        return { renamed: true, files: galleryMoves.length, from: folderRelPath, to: newFolderName, operations };
      }
      const galleryFrom = new Set(galleryMoves.map((move) => path.resolve(move.from)));
      // 一层子目录已由 groups 规划（建目录＋删旧目录），残料遍历不再重复登记同一层。
      const groupDirs = new Set(groups.filter((group) => group !== ''));
      const residualDirs = [];
      const residualMoves = [];
      const collectResidual = (relative) => {
        for (const entry of fsOps.readdirSync(path.join(oldDir, relative), { withFileTypes: true })) {
          const child = path.join(relative, entry.name);
          if (entry.isDirectory()) {
            if (!groupDirs.has(child)) residualDirs.push(child);
            collectResidual(child);
          } else if (!galleryFrom.has(path.resolve(path.join(oldDir, child)))) {
            residualMoves.push({ from: path.join(oldDir, child), to: path.join(newDir, child) });
          }
        }
      };
      collectResidual('');
      const link = planPackageLink(fsOps, {
        packageRoot: pathConfig.packageRoot(),
        sourceFolders: [folderRelPath], targetName: newFolderName, standardName, oldNames, exclusive: true, tagFactsForSource,
        renamePackageFiles,
      });
      applyOperation(fsOps, operations, { from: '', to: newDir, kind: 'mkdir' });
      for (const group of groups) {
        if (group !== '') applyOperation(fsOps, operations, { from: '', to: groupDir(newDir, group), kind: 'mkdir' });
      }
      for (const dir of link.targetDirs) applyOperation(fsOps, operations, { from: '', to: dir, kind: 'mkdir' });
      for (const move of galleryMoves) applyOperation(fsOps, operations, { ...move, kind: 'move' });
      for (const dir of residualDirs) applyOperation(fsOps, operations, { from: '', to: path.join(newDir, dir), kind: 'mkdir' });
      for (const move of residualMoves) applyOperation(fsOps, operations, { ...move, kind: 'move' });
      for (const move of link.moves) applyOperation(fsOps, operations, { ...move, kind: 'move' });
      for (const dir of [...residualDirs].sort((a, b) => b.length - a.length)) {
        applyOperation(fsOps, operations, {
          from: path.join(oldDir, dir), to: '', kind: 'rmdir-source', mustEmpty: true,
        });
      }
      for (const dir of [...link.sourceDirs].reverse()) {
        applyOperation(fsOps, operations, { from: dir, to: '', kind: 'rmdir-source', mustEmpty: true });
      }
      for (const group of [...groups].reverse()) {
        if (group !== '') {
          applyOperation(fsOps, operations, {
            from: groupDir(oldDir, group), to: '', kind: 'rmdir-source', mustEmpty: true,
          });
        }
      }
      applyOperation(fsOps, operations, { from: oldDir, to: '', kind: 'rmdir-source', mustEmpty: true });
      const commitPaths = () => {
        repo.setFolderRelPath(artistId, newFolderName);
        for (const move of galleryMoves) {
          const f = repo.getFile(artistId, move.oldRel);
          if (f) repo.setFileRelPath(f.id, move.newRel);
        }
      };
      if (commitDb) repo.transaction(commitPaths);
      else commitPaths();
      return {
        renamed: true,
        files: galleryMoves.length,
        from: folderRelPath,
        to: newFolderName,
        operations,
      };
    } catch (err) {
      if (err instanceof UndoFailure) throw err;
      if (replayLog) undoOperations(fsOps, operations);
      throw err;
    }
  }

  function renameArtistFolder(request) {
    const result = renameArtistFolderOnce(request);
    return result.ok ? result : { ...result, pending: true };
  }

  function renameArtistFolderOnce({ artistId, standardName, oldNames = [] }) {
    if (!Number.isInteger(artistId) || artistId <= 0) throw badRequest('invalid_artist_id');
    if (typeof standardName !== 'string' || standardName === '') throw badRequest('standard_name_required');
    const folder = repo.getFolder(artistId);
    if (!folder) throw badRequest('artist_folder_not_found');
    const { localName: newFolderName } = toFolderName(standardName);
    const { gate } = pathConfig;
    gate.assertRenameAllowed();
    gate.pause('rename');
    try {
      const result = doRename({
        artistId,
        folderRelPath: folder.rel_path,
        newFolderName,
        standardName,
        oldNames,
      });
      pendingRename = null;
      return { ok: true, ...result };
    } catch (err) {
      if (err instanceof UndoFailure) throw err;
      pendingRename = { artistId, standardName, oldNames, attempts: 0 };
      schedule(() => runBackgroundRetry());
      return { ok: false, continueOnOldDir: true, error: err.message };
    } finally {
      gate.resume('rename');
    }
  }

  function renameArtistFolderWithIdentity({ artistId, standardName, oldNames = [], applyIdentity }) {
    if (!Number.isInteger(artistId) || artistId <= 0) throw badRequest('invalid_artist_id');
    if (typeof standardName !== 'string' || standardName === '') throw badRequest('standard_name_required');
    const folder = repo.getFolder(artistId);
    if (!folder) throw badRequest('artist_folder_not_found');
    const { localName: newFolderName } = toFolderName(standardName);
    const { gate } = pathConfig;
    gate.assertRenameAllowed();
    gate.pause('rename');
    const operations = [];
    try {
      let result;
      try {
        repo.transaction(() => {
          result = doRename({
            artistId,
            folderRelPath: folder.rel_path,
            newFolderName,
            standardName,
            oldNames,
            operations,
            commitDb: false,
            replayLog: false,
          });
          if (result.renamed) applyIdentity();
        });
      } catch (err) {
        undoOperations(fsOps, operations);
        throw err;
      }
      pendingRename = null;
      return { ok: true, ...result };
    } catch (err) {
      if (err instanceof UndoFailure) throw err;
      pendingRename = { artistId, standardName, oldNames, attempts: 0 };
      schedule(() => runBackgroundRetry());
      return { ok: false, continueOnOldDir: true, error: err.message };
    } finally {
      gate.resume('rename');
    }
  }

  function applyNameOrderRenames(renames, renameArtist, nameSnapshots) {
    const completed = [];
    try {
      for (const [index, rename] of renames.entries()) {
        const result = renameArtist(rename);
        if (!result?.ok) throw new Error(result?.error || 'artist_folder_rename_failed');
        if (result.renamed === false) continue;
        const { oldName } = nameSnapshots[index];
        completed.push({ ...rename, oldName, operations: result.operations });
      }
    } catch (err) {
      pendingRename = null;
      for (const prior of completed.reverse()) {
        undoOperations(fsOps, prior.operations);
        repo.transaction(() => {
          repo.setFolderRelPath(prior.artistId, prior.oldName);
          for (const move of prior.operations) {
            if (typeof move.oldRel !== 'string' || typeof move.newRel !== 'string') continue;
            const file = repo.getFile(prior.artistId, move.newRel);
            if (file) repo.setFileRelPath(file.id, move.oldRel);
          }
        });
      }
      throw err;
    }
  }

  function retryPendingRename() {
    if (!pendingRename) return { retried: false, reason: 'no_pending_rename' };
    const job = pendingRename;
    if (job.failed) return { retried: false, reason: 'pending_failed' };
    job.attempts += 1;
    const folder = repo.getFolder(job.artistId);
    const { localName: newFolderName } = toFolderName(job.standardName);
    pathConfig.gate.pause('rename');
    try {
      pathConfig.gate.assertRenameAllowed();
      const result = doRename({
        artistId: job.artistId,
        folderRelPath: folder.rel_path,
        newFolderName,
        standardName: job.standardName,
        oldNames: job.oldNames,
      });
      pendingRename = null;
      return { ok: true, attempts: job.attempts, ...result };
    } catch (err) {
      if (err instanceof UndoFailure) throw err;
      if (job.attempts >= MAX_RENAME_RETRIES) {
        pendingRename = null;
        return { ok: false, exhausted: true, attempts: job.attempts, continueOnOldDir: true, error: err.message };
      }
      schedule(() => runBackgroundRetry());
      return { ok: false, attempts: job.attempts, continueOnOldDir: true, error: err.message };
    } finally {
      pathConfig.gate.resume('rename');
    }
  }

  function mergeArtistFolders({ artistId, sourceFolders, standardName, oldNames = [] }) {
    if (!Number.isInteger(artistId) || artistId <= 0) throw badRequest('invalid_artist_id');
    if (!Array.isArray(sourceFolders) || sourceFolders.length < 2) throw badRequest('source_folders_required');
    pathConfig.gate.assertRenameAllowed();
    const { localName: targetName } = toFolderName(standardName);
    const targetDir = path.join(root(), targetName);
    if (fsOps.existsSync(targetDir) && !fsOps.statSync(targetDir).isDirectory()) {
      throw new Error('target_is_not_directory');
    }
    const targetExisted = fsOps.existsSync(targetDir);
    const operations = [];
    const relUpdates = [];
    const merged = sourceFolders.filter((folder) => folder !== targetName);
    try {
      const takenByGroup = new Map();
      const takenFor = (group) => {
        if (!takenByGroup.has(group)) {
          const dstGroup = groupDir(targetDir, group);
          takenByGroup.set(group, fsOps.existsSync(dstGroup) ? fileNamesIn(fsOps, dstGroup) : new Set());
        }
        return takenByGroup.get(group);
      };
      const groupsToCreate = new Set();
      const plannedMoves = [];
      for (const folder of merged) {
        const srcDir = path.join(root(), folder);
        for (const group of groupsOf(fsOps, srcDir)) {
          const srcGroup = groupDir(srcDir, group);
          const dstGroup = groupDir(targetDir, group);
          if (group !== '') {
            if (fsOps.existsSync(dstGroup)) {
              if (!fsOps.statSync(dstGroup).isDirectory()) throw new Error('target_group_is_not_directory');
            }
            groupsToCreate.add(group);
          }
          for (const p of filePlan(fsOps, srcGroup, { standardName, oldNames, taken: takenFor(group), tagFactsForSource })) {
            const move = {
              from: path.join(srcGroup, p.from),
              to: path.join(dstGroup, p.to),
              kind: 'move',
            };
            plannedMoves.push(move);
            relUpdates.push({ oldRel: rel(folder, group, p.from), newRel: rel(targetName, group, p.to) });
          }
        }
      }
      const link = planPackageLink(fsOps, {
        packageRoot: pathConfig.packageRoot(),
        sourceFolders: merged, targetName, standardName, oldNames, exclusive: false, tagFactsForSource,
      });
      if (!targetExisted) groupsToCreate.add('');
      for (const group of [...groupsToCreate].reverse()) {
        applyOperation(fsOps, operations, { from: '', to: groupDir(targetDir, group), kind: 'mkdir' });
      }
      for (const dir of link.targetDirs) applyOperation(fsOps, operations, { from: '', to: dir, kind: 'mkdir' });
      for (const move of plannedMoves) applyOperation(fsOps, operations, move);
      operations.push({ from: '', to: '', kind: 'barrier' });
      for (const move of link.moves) applyOperation(fsOps, operations, { ...move, kind: 'move' });
      for (const dir of [...link.sourceDirs].reverse()) {
        applyOperation(fsOps, operations, { from: dir, to: '', kind: 'rmdir-source' });
      }
      for (const folder of merged) {
        const srcDir = path.join(root(), folder);
        for (const sub of listSubdirs(fsOps, srcDir)) {
          const dir = groupDir(srcDir, sub);
          if (fsOps.existsSync(dir)) applyOperation(fsOps, operations, { from: dir, to: '', kind: 'rmdir-source' });
        }
        if (fsOps.existsSync(srcDir)) applyOperation(fsOps, operations, { from: srcDir, to: '', kind: 'rmdir-source' });
      }
      repo.transaction(() => {
        repo.setFolderRelPath(artistId, targetName);
        for (const u of relUpdates) {
          const f = repo.getFile(artistId, u.oldRel);
          if (f) repo.setFileRelPath(f.id, u.newRel);
        }
      });
      return { ok: true, moved: relUpdates.length, target: targetName };
    } catch (err) {
      if (err instanceof UndoFailure) throw err;
      undoOperations(fsOps, operations);
      return { ok: false, moved: 0, error: err.message };
    }
  }

  function clearForArtist(artistId) {
    if (pendingRename && pendingRename.artistId === artistId) pendingRename = null;
  }

  return {
    renameArtistFolder,
    renameArtistFolderOnce,
    renameArtistFolderWithIdentity,
    applyNameOrderRenames,
    retryPendingRename,
    mergeArtistFolders,
    clearForArtist,
    pending: () => (pendingRename ? { ...pendingRename } : null),
  };
}
