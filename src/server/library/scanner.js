// 文件夹级同步、启动/手动扫描、路径不可用冻结（方案 §2.5；seq 571/572/573/574/575/577）。
// notes[4]：本地扫描与核查时机 = 574/575/585/586；本文件只做「扫描时」的文件夹级与文件级同步，
// 不注册任何文件系统监听（575(2)），不在浏览/卡片渲染路径发起检查（585(2)）。
// §3.3：新画师文件夹建档只经 identity/repository.js#ensureArtistFromFolder；
//        文件夹缺席后的清除只经 library/removal.js（唯一删除入口）。
import fs from 'node:fs';
import path from 'node:path';
import { setImmediate as yieldTurn, setTimeout as delay } from 'node:timers/promises';
import { parseImageName, isRotationSidecar, isImageFileName, rel, identityOf } from './naming.js';
import { conflict } from '../errors.js';
import { scanContentKey } from './content-key.js';
import { subdirNames } from './directory.js';
import { pathUnavailable } from './path-config.js';

function ignoreMissingEntry(err) {
  if (err.code === 'ENOENT' || err.code === 'ENOTDIR') return undefined;
  throw err;
}

// 版本归属唯一入口：attributeVersion 输入（来源站点/PID/页、文件实际内容键）→ 版本行 id 或 null。
// 扫描不自行推断「当前版」；无法验证的字节不登记版本归属。
export function createScanner({ yieldBackground = yieldTurn, repo, identityRepo, pathConfig, removal, fsOps = fs, attributeVersion }) {
  const { readdir, readFile, stat } = fsOps.promises;
  const entriesOf = (dir) => readdir(dir, { withFileTypes: true });

  // Windows 共享冲突只重读当前原图。持续占用仍上报，不能用旧内容完成校验。
  async function readOriginal(file, assertRoot) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await readFile(file);
      } catch (err) {
        if (err.code !== 'EBUSY' || attempt === 3) return ignoreMissingEntry(err);
        await delay(100 * 2 ** attempt);
        assertRoot();
      }
    }
  }

  async function verifyFile(root, folder, relPath, identity, before, assertRoot, stamp) {
    const { artist_id: artistId, rel_path: folderName } = folder;
    const pageKey = identity.pageIndex === null ? null : `p${identity.pageIndex}`;
    await yieldBackground();
    assertRoot();
    const bytes = await readOriginal(path.join(root, relPath), assertRoot);
    if (bytes === undefined) return;
    const contentKey = await scanContentKey(bytes);
    assertRoot();
    if (repo.getFolder(artistId)?.rel_path !== folderName) return;
    const existing = repo.getFile(artistId, relPath);
    // A download can replace the bytes and record while the disk read is outstanding.
    if (before?.id !== existing?.id || before?.contentKey !== existing?.contentKey) return;
    // 字节未变时保留既有归属（它是对这批字节建立的事实）；字节变了才重新按内容核验。
    const unchanged = existing != null && existing.contentKey === contentKey;
    if (unchanged && existing.owned && existing.stamp === stamp) return contentKey;
    const versionId = unchanged
      ? existing.versionId
      : attributeVersion({ source: identity.source, sourcePid: identity.sourcePid, pageKey, contentKey });
    repo.upsertFile({
      artistId,
      relPath,
      present: existing ? existing.present : 1,
      owned: 1,
      contentKey,
      versionId,
      stamp,
    });
    return contentKey;
  }

  async function scanDir(root, relDir, entries, folder, result, assertRoot, deferred, startup) {
    const { artist_id: artistId, rel_path: folderName } = folder;
    const knownArtists = new Set([folderName]);
    const stamps = [];
    const names = entries.filter((entry) => entry.isFile()).map((entry) => entry.name).sort();
    for (const [index, name] of names.entries()) {
      if (index && index % 64 === 0) {
        assertRoot();
        if (stamps.length) repo.rememberStamps(stamps.splice(0));
        await yieldBackground();
        assertRoot();
      }
      if (isRotationSidecar(name)) continue;
      const relPath = rel(relDir, name);
      const parsed = parseImageName(name, knownArtists);
      const before = repo.getFile(artistId, relPath);
      const identity = before?.versionId != null ? repo.versionIdentity(before.versionId) : identityOf(parsed);
      // 573：无法可靠归属的图片 → 不记录、不移动、不改名、不入瀑布流，只进人工核对清单。
      // 非图片元数据文件（如 _name_history.md）不列入。
      if (!identity) {
        if (isImageFileName(name)) result.unattributed.push(relPath);
        continue;
      }
      // 572：可靠匹配 = 文件名中的画师名与目录名（＝画师名＝真值）一致。
      // 子目录是按名分组的容器，不是画师身份，故子目录内文件仍与画师目录名比对。
      // Y 文法（1030）：画师名是标签之一——有标签时按标签表核对画师/目录一致性（O-04 收敛）；
      // 无标签时文件名不含画师信息、目录名承载归属，不构成矛盾。P/D 文法：画师名是独立段，按 artist 段核对。
      const matchesFolder = !parsed || parsed.gallery || parsed.host === 'yande.re' || parsed.artist === folderName;
      if (!matchesFolder) {
        result.unattributed.push(relPath);
        continue;
      }
      const info = await stat(path.join(root, relPath)).catch(ignoreMissingEntry);
      if (!info?.isFile()) continue;
      const stamp = `${info.dev}:${info.ino}:${info.size}:${info.mtimeMs}:${info.ctimeMs}`;
      const registered = startup && before?.owned && before.present && before.contentKey;
      const indexed = registered && (before.stamp == null || before.stamp === stamp);
      if (indexed && before.stamp == null) stamps.push({ id: before.id, contentKey: before.contentKey, stamp });
      if (indexed && !deferred) continue;
      const verify = async () => {
        const key = await verifyFile(root, folder, relPath, identity, before, assertRoot, stamp);
        if (key !== undefined) result.updated.push(relPath);
        return key;
      };
      if (registered && deferred) deferred.set(relPath, { verify, changed: !indexed });
      else await verify();
    }
    assertRoot();
    if (stamps.length) repo.rememberStamps(stamps);
  }

  async function scan(deferred, startup = false) {
    const root = pathConfig.root();
    const assertRoot = () => {
      if (pathConfig.root() !== root) throw conflict('library_root_changed');
    };
    // 577：库路径不可访问 → 冻结同步，不触发批量删除，不报「画师已删除」。
    if (!await stat(root).then((entry) => entry.isDirectory(), pathUnavailable)) {
      return {
        reason: 'path_unavailable', frozen: true,
        added: [], removedFolders: [], unattributed: [], updated: [],
      };
    }
    const folderNames = subdirNames(await entriesOf(root));
    const result = {
      reason: 'ok', frozen: false,
      added: [], removedFolders: [], unattributed: [], updated: [],
    };
    for (const name of folderNames) {
      await yieldBackground();
      assertRoot();
      const entries = await entriesOf(path.join(root, name)).catch(ignoreMissingEntry);
      assertRoot();
      if (entries === undefined) continue;
      let folder = repo.findFolderByRelPath(name);
      if (!folder) {
        // 571：新文件夹 → 收录、初始勾选、身份未确认保持待识别不抓取。
        const artistId = identityRepo.ensureArtistFromFolder(name);
        repo.upsertFolder({ artistId, relPath: name });
        folder = { artist_id: artistId, rel_path: name };
        result.added.push(name);
      }
      await scanDir(root, name, entries, folder, result, assertRoot, deferred, startup);
      // D019:36：一层子目录本身不产生图库记录、不是展示单位；只有其内文件入库。
      for (const sub of subdirNames(entries)) {
        if (repo.getFolder(folder.artist_id)?.rel_path !== name) break;
        const subDir = rel(name, sub);
        const subEntries = await entriesOf(path.join(root, subDir)).catch(ignoreMissingEntry);
        if (subEntries === undefined) continue;
        await scanDir(root, subDir, subEntries, folder, result, assertRoot, deferred, startup);
      }
    }
    // 574/570/583：文件夹级移除在本次扫描确认盘上缺席后同步清除（确认＝盘上核实缺席）。
    const onDisk = new Set(subdirNames(await entriesOf(root)));
    assertRoot();
    for (const folder of repo.listFolders()) {
      if (!onDisk.has(folder.rel_path)) {
        // Enumeration and individual file reads can span a rename or a root switch.
        const entry = await stat(path.join(root, folder.rel_path)).catch(ignoreMissingEntry);
        if (entry?.isDirectory() || !await stat(root).then((entry) => entry.isDirectory(), pathUnavailable)) continue;
        assertRoot();
        if (repo.getFolder(folder.artist_id)?.rel_path !== folder.rel_path) continue;
        removal.removeArtist({ artistId: folder.artist_id, confirmed: true });
        result.removedFolders.push(folder.rel_path);
      }
    }
    return result;
  }

  return { scan };
}
