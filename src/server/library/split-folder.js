import fs from 'node:fs';
import path from 'node:path';
import { conflict } from '../errors.js';
import { contentKeyOfFile } from './content-key.js';
import { applyOperation, undoOperations } from './rename-undo.js';
import { planSplitPackage } from './package-link.js';
import { dedupeName, parseImageName, rel, replaceArtistName, rotationSidecarOf, toFolderName } from './naming.js';

export function folderConflict(folder, ownerArtistId) {
  const error = ownerArtistId ? '同名文件夹已有归属，请确认是否为同一画师' : '文件夹已占用，请另选目录名';
  return Object.assign(conflict(error), { payload: { error, conflict: 'folder_owner', folder, ownerArtistId } });
}

// 操作日志跨越最外层事务，连提交失败也按相反顺序撤回。
export function withSplitFolder({ repo, pathConfig }, commit) {
  pathConfig.gate.assertRenameAllowed();
  const root = pathConfig.root();
  const packageRoot = pathConfig.packageRoot();
  const operations = [];
  const apply = op => applyOperation(fs, operations, op);
  function assign(artistId, name, files) {
    const folder = repo.getFolder(artistId)?.rel_path ?? toFolderName(name).localName;
    if (!folder || /[. ]$|[\\/:]/.test(folder)) throw conflict('画师文件夹名称无效');
    const dir = path.join(root, folder);
    const registered = repo.findFolderByRelPath(folder);
    const entry = fs.lstatSync(dir, { throwIfNoEntry:false });
    if ((registered && registered.artist_id !== artistId)
      || (entry && (!entry.isDirectory() || (!registered && fs.readdirSync(dir).length)))) {
      throw folderConflict(folder, registered?.artist_id);
    }
    if (!entry) apply({ kind:'mkdir', to:dir });
    if (!registered) repo.upsertFolder({ artistId, relPath:folder });
    for (const file of files) {
      const parts = file.rel_path.split('/');
      const base = parts.pop();
      const oldFolder = parts.shift();
      if (repo.getFolder(file.artist_id)?.rel_path !== oldFolder || parts.length > 1
        || [oldFolder, ...parts, base].some(part => !part || /[. ]$|[\\:]/.test(part))) {
        throw conflict('invalid_source_path');
      }
      const src = path.join(root, file.rel_path);
      const actual = path.relative(fs.realpathSync(root), fs.realpathSync(src));
      if (actual !== path.normalize(file.rel_path) || (file.contentKey && contentKeyOfFile(src) !== file.contentKey)) {
        throw conflict('source_changed');
      }
      const group = rel(folder, ...parts);
      const parent = path.join(root, group);
      if (parts.length) {
        const sub = fs.lstatSync(parent, { throwIfNoEntry:false });
        if (sub && !sub.isDirectory()) throw conflict('target_conflict');
        if (!sub) apply({ kind:'mkdir', to:parent });
      }
      const taken = new Set(fs.readdirSync(parent));
      // Y 标签表保留原署名及次序。独立画师段随目录改名，否则下次扫描无法认领。
      const parsed = parseImageName(base);
      const renamed = parsed.host ? base : replaceArtistName(base, {
        oldNames:[parsed.artist], standardName:name,
      });
      const target = dedupeName(renamed ?? base, taken);
      const dst = path.join(parent, target);
      if (fs.existsSync(dst) || fs.existsSync(rotationSidecarOf(dst))) throw conflict('target_conflict');
      apply({ kind:'move', from:src, to:dst });
      if (fs.existsSync(rotationSidecarOf(src))) {
        apply({ kind:'move', from:rotationSidecarOf(src), to:rotationSidecarOf(dst) });
      }
      const targetRel = rel(group, target);
      for (const op of planSplitPackage(fs, packageRoot, file.rel_path, targetRel)) apply(op);
      repo.transferFile(file.id, artistId, targetRel);
    }
  }
  try {
    return commit(assign);
  } catch (err) {
    undoOperations(fs, operations);
    throw err;
  }
}
