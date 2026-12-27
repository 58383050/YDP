// 下载域服务（708—739）：准入（含实得尺寸）→ 有效任务去重 → 建任务 → 中止。
// 面板/历史读模型在 read-model.js，生产默认依赖装配在 domain.js。
import fs from 'node:fs';
import path from 'node:path';
import { badRequest } from '../errors.js';
import { contentKeyOfFile } from '../library/content-key.js';
import { rel, toFolderName } from '../library/naming.js';
import { DOWNLOAD_TIERS } from '../../shared/download-tiers.js';
import { selectDownloadVersion } from './source-selection.js';
import { downloadFileName, downloadHostOf, extensionOfUrl, withExtension } from './naming.js';
import { freeNameOf } from './occupancy.js';
import { downloadSourceOf } from './source-of.js';
import { sameContent } from './version-identity.js';
import { pageIndexOf } from '../platform/page-key.js';

// 正式下载准入的唯一实现：站点、扩展名、文件名与目标路径。卡片链与实例验收共用，
// 验收能通过的下载 URL 必然也能被正式链命名与落盘。
export function downloadPlanOf({
  url, source = null, sourcePid, artistName, tags = [], tagTypes = {}, pageIndex = 0, tier = null, folder = null, extension, galleryName,
}) {
  const site = (source ?? downloadSourceOf(url))?.toLowerCase() ?? null;
  const ext = extension ?? extensionOfUrl(url);
  if (site == null || ext == null) throw badRequest('card_source_unknown');
  const fileName = downloadFileName({
    source: site,
    host: downloadHostOf(url),
    galleryName,
    sourcePid,
    pageIndex,
    artistName,
    tags,
    tagTypes,
    ext,
  });
  if (fileName == null) throw badRequest('card_source_unknown');
  // 479：可信社团归属作品的归档目标只有社团文件夹（由调用方按归属唯一谓词解析后传入）；
  // 无可信社团归属（folder=null）沿用画师目录。文件命名不变。
  const targetFolder = folder ?? toFolderName(artistName).localName;
  const hasNumTier = DOWNLOAD_TIERS.includes(tier);
  return {
    source: site,
    ext,
    pageIndex,
    targetRelPath: hasNumTier ? rel(targetFolder, String(tier), fileName) : rel(targetFolder, fileName),
  };
}

function validate(input) {
  const contentKey =
    typeof input.contentKey === 'string' && input.contentKey.trim() !== ''
      ? input.contentKey.trim().toLowerCase()
      : null;
  const pageKey = input.pageKey == null || input.pageKey === '' ? null : String(input.pageKey);
  const pageNumber = pageIndexOf(pageKey);
  const sourcePid = input.sourcePid == null ? null : String(input.sourcePid).trim() || null;
  const versionId = Number.isInteger(input.versionId) ? input.versionId : null;
  const ok =
    Number.isInteger(input.artistId) &&
    input.artistId > 0 &&
    Number.isInteger(input.workId) &&
    input.workId > 0 &&
    Number.isInteger(input.pageIndex) &&
    input.pageIndex >= 0 &&
    typeof input.url === 'string' &&
    input.url !== '' &&
    typeof input.ext === 'string' &&
    typeof input.targetRelPath === 'string' &&
    input.targetRelPath !== '' &&
    (pageKey === null || pageNumber !== null) &&
    (pageNumber === null || pageNumber === input.pageIndex) &&
    ((input.source ?? downloadSourceOf(input.url)) == null || sourcePid !== null);
  if (!ok) throw badRequest('invalid_request');
  return { ...input, contentKey, sourcePid, pageKey, versionId };
}

export function createDownloadUnitService({
  repo,
  libraryRepo,
  rootOf,
  resolveCard,
  clock,
  runEpoch,
  versionIdOf = () => null,
  dedupPeersOf = () => [],
  wake = () => {},
  onDeferredAdmitted = () => {},
  deferred,
  archiveFolderOf = () => null,
}) {
  const freeNameFor = (relPath) => freeNameOf({
    root: rootOf(),
    relPath,
    repo,
    libraryRepo,
  });
  const ignoredFsErrors = new Set(['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM']);
  function fileComplete(root, relPath) {
    try {
      const stat = fs.statSync(path.join(root, relPath));
      return stat.isFile() && stat.size > 0;
    } catch (err) {
      if (!ignoredFsErrors.has(err.code)) throw err;
      return false;
    }
  }

  function fileContentKey(root, relPath) {
    try {
      return contentKeyOfFile(path.join(root, relPath));
    } catch (err) {
      if (!ignoredFsErrors.has(err.code)) throw err;
      return null;
    }
  }

  // 710/721/735/736（GM-024/287/207）：本地完成＝请求版本在本地有完整原图。
  // 有内容键：只认实际字节全等（跨站共享）；无内容键：只认归属同一版本行的在盘文件
  // （版本行 id 是 P 站唯一版本事实，旧版文件不得冒充当前版）；
  // 两侧都没有版本事实的低层请求，才以目标路径非空文件为完成（721 旧请求形态）。
  function peerLocalComplete(root, unit) {
    const peers = dedupPeersOf(unit);
    if (!peers.length) return false;
    const files = libraryRepo.listFiles(unit.artistId).filter((file) => file.present);
    if (!files.length) return false;
    for (const peer of peers) {
      const ids = new Set(peer.versionIds ?? []);
      const keys = new Set((peer.contentKeys ?? []).filter(Boolean).map((k) => k.toLowerCase()));
      for (const file of files) {
        const matched = (file.versionId != null && ids.has(file.versionId))
          || (file.contentKey != null && keys.has(String(file.contentKey).toLowerCase()));
        if (matched && fileComplete(root, file.rel_path)) return true;
      }
    }
    return false;
  }

  function localCompleteOf(unit) {
    const root = rootOf();
    if (unit.contentKey != null) {
      const candidates = [unit.targetRelPath];
      for (const file of libraryRepo.listFiles(unit.artistId)) {
        if (!file.present) continue;
        // 已登记内容键且与请求不同的行不必再读字节；缺键的行必须按实际摘要核验。
        if (file.contentKey != null && !sameContent(file.contentKey, unit.contentKey)) continue;
        candidates.push(file.rel_path);
      }
      if (candidates.some(
        (relPath) =>
          fileComplete(root, relPath) && sameContent(fileContentKey(root, relPath), unit.contentKey),
      )) return true;
      return peerLocalComplete(root, unit);
    }
    if (unit.versionId != null) {
      if (libraryRepo
        .listFiles(unit.artistId)
        .some((file) => file.versionId === unit.versionId && fileComplete(root, file.rel_path))) {
        return true;
      }
      return peerLocalComplete(root, unit);
    }
    return fileComplete(root, unit.targetRelPath) || peerLocalComplete(root, unit);
  }

  // 726/GM-207：目标路径的归属在准入后一次定下，任务行只存这一个路径，落盘方只按它写。
  // 708 显式点击入口：请求体只带卡片身份（workId/pageKey/tier/angle）时，
  // 由注入的 resolveCard 定位作品并解析 url；命名与准入同源（downloadFileName）。
  async function resolveCardUnit(card, snapshotVersionId, isCurrent) {
    const resolved = await resolveCard(card, isCurrent);
    if (!resolved) throw badRequest('card_source_unavailable');
    if (resolved.deferred || resolved.localComplete) return resolved;
    // 单页卡（pageKey 缺省）沿用页 0 口径；具名页由 page-key 唯一解释。
    const pageIndex = pageIndexOf(card.pageKey) ?? 0;
    const artistFolder = libraryRepo.getFolder(resolved.artistId)?.rel_path;
    const plan = downloadPlanOf({
      url: resolved.url,
      extension: resolved.extension,
      source: resolved.source ?? null,
      sourcePid: resolved.sourcePid,
      artistName: resolved.galleryName && artistFolder ? path.basename(artistFolder) : resolved.artistName,
      galleryName: resolved.galleryName,
      tags: resolved.tags ?? [],
      tagTypes: resolved.tagTypes ?? {},
      pageIndex,
      tier: card.tier,
      folder: resolved.credited ? artistFolder : archiveFolderOf(card) ?? artistFolder,
    });
    const versionId = resolved.versionId ?? snapshotVersionId ?? versionIdOf({
      workId: card.workId,
      source: plan.source,
      sourcePid: resolved.sourcePid,
      pageKey: card.pageKey,
    });
    const rawAngle = card.angle == null ? 0 : Number(card.angle);
    const angle = Number.isFinite(rawAngle) ? ((Math.round(rawAngle / 90) * 90 % 360) + 360) % 360 : 0;
    const hasNumTier = DOWNLOAD_TIERS.includes(card.tier);
    return {
      artistId: resolved.artistId,
      workId: card.workId,
      sourcePid: resolved.sourcePid,
      pageKey: card.pageKey,
      replacePath: resolved.replacePath,
      force: card.force === true,
      pageIndex,
      url: resolved.url,
      source: plan.source,
      ext: plan.ext,
      targetRelPath: plan.targetRelPath,
      angle,
      tier: hasNumTier ? card.tier : null,
      tags: resolved.tags ?? [],
       tagTypes: resolved.tagTypes ?? {},
      contentKey: resolved.contentKey,
      versionId,
      originalSize: resolved.originalSize,
      candidates: resolved.candidates,
    };
  }

  function request(unitInput) {
    if (unitInput.localComplete) return { accepted: true, created: false, reason: 'local_complete' };
    const unit = validate(unitInput);
    const version = selectDownloadVersion({
      // 原位重下保留原图，不选取可能变更扩展名和回落路径的有损替代版。
      candidates: unit.replacePath ? [] : unit.candidates,
      url: unit.url,
      ext: unit.ext,
      originalSize: unit.originalSize,
    });
    const selected = {
      ...unit,
      tags: unit.tags ?? [],
      contentKey: version.url === unit.url ? unit.contentKey : null,
      url: version.url,
      ext: version.ext,
      targetRelPath: withExtension(unit.targetRelPath, version.ext),
    };
    const existing = repo.findActive(selected);
    if (existing) return { accepted: true, created: false, reason: 'task_exists', task: existing };
    for (const peer of dedupPeersOf(selected)) {
      const peerIndex = pageIndexOf(peer.pageKey) ?? 0;
      const peerVersions = peer.versionIds?.length ? peer.versionIds : [null];
      const peerKeys = [null, ...(peer.contentKeys ?? [])];
      for (const peerVersionId of peerVersions) {
        for (const peerKey of peerKeys) {
          const peerTask = repo.findActive({
            artistId: selected.artistId,
            workId: peer.workId,
            pageIndex: peerIndex,
            contentKey: peerKey,
            versionId: peerVersionId,
          });
          if (peerTask) return { accepted: true, created: false, reason: 'task_exists', task: peerTask };
        }
      }
    }
    if (!unit.force && localCompleteOf(selected)) {
      return { accepted: true, created: false, reason: 'local_complete' };
    }
    const task = repo.createTask({
      ...selected,
      targetRelPath: selected.replacePath ?? freeNameFor(selected.targetRelPath),
      lossy: version.lossy ? 1 : 0,
      stream: version.stream ? 1 : 0,
      angle: selected.angle ?? 0,
      expectedWidth: version.expectedWidth ?? null,
      expectedHeight: version.expectedHeight ?? null,
      // 1066/DL-01：替代版把原件回落事实随任务行落库——原件来源、扩展名、目标路径与体积上限。
      originalUrl: version.lossy ? unit.url : null,
      originalExt: version.lossy ? unit.ext : null,
      originalRelPath: version.lossy ? freeNameFor(unit.targetRelPath) : null,
      originalSize: version.lossy ? version.originalSize : null,
      runEpoch,
      now: clock(),
    });
    wake();
    return { accepted: true, created: true, task };
  }

  // 708/R7：同卡片显式点击与后台等待重试严格分流：
  // 1) latestIntent 仅由用户/重下显式点击 requestCard 同步递增；
  // 2) activeClicks 记录该卡当前在途的显式点击数；
  // 3) 内部重试 retryDeferred 绝不递增 latestIntent，且无论解析前或返回后，只要该卡存在
  //    在途显式点击或更新的意图序号，旧重试立即让位，绝不建单或覆写/删除等待行。
  const latestIntent = new Map();
  const activeClicks = new Map();
  const intentKey = (card) => `${card.workId}#${card.pageKey ?? ''}`;

  function holdClick(card, offline = false) {
    return deferred.hold({
      workId: card.workId, pageKey: card.pageKey ?? null, tier: card.tier ?? null,
      angle: card.angle ?? 0, force: card.force === true, ...(offline && { offline: true }),
    });
  }

  async function runAdmission(card, isValidTurn, onSuperseded) {
    const snapshot = versionIdOf({
      workId: card.workId,
      source: null,
      sourcePid: null,
      pageKey: card.pageKey,
    });
    try {
      const unit = await resolveCardUnit(card, snapshot, isValidTurn);
      if (!isValidTurn()) return onSuperseded();
      if (unit.deferred) return holdClick(card, unit.offline);
      const result = request(unit);
      if (result.task?.id != null) {
        onDeferredAdmitted({ workId: card.workId, pageKey: card.pageKey ?? null, taskId: result.task.id });
      }
      deferred.release({ workId: card.workId, pageKey: card.pageKey ?? null });
      return result;
    } catch (err) {
      if (err.status === 400 && isValidTurn()) {
        deferred.release({ workId: card.workId, pageKey: card.pageKey ?? null });
      }
      throw err;
    }
  }

  // HTTP/重下显式点击入口：只接受卡片身份，事实一律由服务端 resolveCardUnit 解析。
  // 712：批量形态只在请求面判这一次；已解析单位入口 request() 不再带批量词汇。
  // 已解析单位仅供进程内 request() 使用，不作为公开请求体的旁路。
  async function requestCard(card) {
    if (!card || typeof card !== 'object') throw badRequest('invalid_request');
    if (Array.isArray(card.items)) return { accepted: false, created: false, reason: 'batch_not_supported' };
    const key = intentKey(card);
    const seq = (latestIntent.get(key) ?? 0) + 1;
    latestIntent.set(key, seq);
    activeClicks.set(key, (activeClicks.get(key) ?? 0) + 1);
    const isLatest = () => latestIntent.get(key) === seq;
    const superseded = () => ({ accepted: true, created: false, reason: 'source_deferred' });
    const receipt = Promise.withResolvers();
    const timer = setTimeout(() => {
      try {
        receipt.resolve(isLatest() ? holdClick(card) : superseded());
      } catch (error) {
        receipt.reject(error);
      }
    }, 1500);
    const admission = runAdmission(card, isLatest, superseded).finally(() => {
      clearTimeout(timer);
      const remaining = (activeClicks.get(key) ?? 1) - 1;
      if (remaining <= 0) activeClicks.delete(key);
      else activeClicks.set(key, remaining);
    });
    return Promise.race([admission, receipt.promise]);
  }

  // 后台等待自动重试内部入口（仅供 domain.js 装配给 deferred-request.js，不暴露给 HTTP 路由）：
  // 绝不递增 latestIntent；若在途已有显式点击或解析期间出现更新意图，立即让位。
  async function retryDeferred(card) {
    const key = intentKey(card);
    const startIntent = latestIntent.get(key) ?? 0;
    const isUnpreempted = () => (activeClicks.get(key) ?? 0) === 0 && (latestIntent.get(key) ?? 0) === startIntent;
    if (!isUnpreempted()) return { accepted: true, created: false, reason: 'retry_superseded' };
    return runAdmission(card, isUnpreempted, () => ({ accepted: true, created: false, reason: 'retry_superseded' }));
  }

  return {
    requestCard,
    retryDeferred,
  };
}
