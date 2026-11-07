// 文件夹级同步、启动/手动扫描、路径不可用冻结（方案 §2.5；seq 571/572/573/574/575/577）。
// notes[4]：本地扫描与核查时机 = 574/575/585/586；本文件只做「扫描时」的文件夹级与文件级同步，
// 不注册任何文件系统监听（575(2)），不在浏览/卡片渲染路径发起检查（585(2)）。
// §3.3：新画师文件夹建档只经 identity/repository.js#ensureArtistFromFolder；
//        文件夹缺席后的清除只经 library/removal.js（唯一删除入口）。
import fs from 'node:fs';
import path from 'node:path';
import { parseImageName, isRotationSidecar, isImageFileName, rel } from './naming.js';

// 目录枚举的唯一出处：图库根下的画师目录与画师目录下的一层子目录都走这里。
export function listSubdirs(fsOps, dir) {
  return fsOps
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

function listFileNames(fsOps, dir) {
  return fsOps
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .sort();
}

export function createScanner({ repo, identityRepo, pathConfig, removal, fsOps = fs }) {
  function scanDir(dir, relDir, artistId, result) {
    for (const name of listFileNames(fsOps, dir)) {
      if (isRotationSidecar(name)) continue;
      const relPath = rel(relDir, name);
      const parsed = parseImageName(name);
      // 573：无法可靠归属的图片 → 不记录、不移动、不改名、不入瀑布流，只进人工核对清单。
      // 非图片元数据文件（如 _name_history.md）不列入。
      if (parsed === null) {
        if (isImageFileName(name)) result.unattributed.push(relPath);
        continue;
      }
      // 572：可靠匹配 = 文件名中的画师名与目录名（＝画师名＝真值）一致。
      // 子目录是按名分组的容器，不是画师身份，故子目录内文件仍与画师目录名比对。
      if (parsed.artist === null || parsed.artist !== relDir.split('/')[0]) {
        result.unattributed.push(relPath);
        continue;
      }
      const existing = repo.getFile(artistId, relPath);
      repo.upsertFile({
        artistId,
        relPath,
        present: existing ? existing.present : 1,
        owned: 1,
      });
      result.updated.push(relPath);
    }
  }

  function scanFolderFiles(root, folder, result) {
    const topDir = path.join(root, folder.rel_path);
    const artistId = folder.artist_id;
    scanDir(topDir, folder.rel_path, artistId, result);
    // D019:36：一层子目录本身不产生图库记录、不是展示单位；只有其内文件入库。
    for (const sub of listSubdirs(fsOps, topDir)) {
      scanDir(path.join(topDir, sub), rel(folder.rel_path, sub), artistId, result);
    }
  }

  function scan() {
    const status = pathConfig.status();
    // 577：库路径不可访问 → 冻结同步，不触发批量删除，不报「画师已删除」。
    if (!status.pathAvailable) {
      return {
        reason: 'path_unavailable', frozen: true,
        added: [], removedFolders: [], unattributed: [], updated: [],
      };
    }
    const root = status.root;
    const folderNames = listSubdirs(fsOps, root);
    const onDisk = new Set(folderNames);
    const result = {
      reason: 'ok', frozen: false,
      added: [], removedFolders: [], unattributed: [], updated: [],
    };
    for (const name of folderNames) {
      let folder = repo.findFolderByRelPath(name);
      if (!folder) {
        // 571：新文件夹 → 收录、初始勾选、身份未确认保持待识别不抓取。
        const artistId = identityRepo.ensureArtistFromFolder(name);
        repo.upsertFolder({ artistId, relPath: name });
        folder = { artist_id: artistId, rel_path: name };
        result.added.push(name);
      }
      scanFolderFiles(root, folder, result);
    }
    // 574/570/583：文件夹级移除在本次扫描确认盘上缺席后同步清除（确认＝盘上核实缺席）。
    for (const folder of repo.listFolders()) {
      if (!onDisk.has(folder.rel_path)) {
        removal.removeArtist({ artistId: folder.artist_id, confirmed: true });
        result.removedFolders.push(folder.rel_path);
      }
    }
    return result;
  }

  return { scan };
}
