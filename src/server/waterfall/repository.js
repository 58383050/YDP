import { createRequire } from 'node:module';
const native = createRequire(import.meta.url)('../native/projection.node');
// B05 瀑布流卡片本地文件读模型（seq 696/726/736/738 的唯一出处）。
// 问题＝「一张卡当前的本地文件是哪一份」及其派生的展示路径、下载态、预览事实与定位目标。
// 页身份由 page-identity.js 唯一推导（seq 646 一页一卡／683 准入页），本文件只消费其导出；
// 已发布集合与作品来源事实取自 released-facts（唯一投影）；日期归 posted-at、补回归 recovery，
// 二者不因本地文件选择失效，本文件也不复制它们的判定。
// 下载状态只读 local_file（§4 不建 per-work downloaded 列）；画师勾选只读 artist_selection
// （seq 649，既有事实不复制）。

import { fileBelongsToCard } from './card-file.js';
import { createMetadata } from '../platform/works/metadata.js';
import { pageIndexOf } from '../platform/page-key.js';
import { createPostPages } from './post-pages.js';
import { downloadStateOf } from '../library/download-state.js';
import { latestVersionRows } from '../platform/works/versions.js';
import { createScopedReleasedCollector } from './scoped-released.js';

export function createWaterfallRepository({ db, released, libraryRepo, priority, pageIdentity, artistOfAdmittedWork, rotAngleOf = () => 0, attributionOfCard = () => null, cooperation = () => (_tags, _artist, facts) => facts, societyWorksOfArtist = () => [], societyPidsOf = () => [], siteWorksOf }) {
  const { versionRowsOf, pageKeysOf } = pageIdentity;
  const metadataRepo = createMetadata(db, { priority });
  const pagesForProjection = createPostPages(db);
  const { listReleased, releasedOf, listReleasedByWorkIds, sourcesOf } = released;
  const findReleased = (workId) => (
    typeof releasedOf === 'function'
      ? releasedOf(workId)
      : listReleased().find((row) => row.workId === workId) ?? null
  );

  const collectScopedReleasedRows = createScopedReleasedCollector({
    db,
    listReleased,
    listReleasedByWorkIds,
    societyWorksOfArtist,
  });

  // 卡片本地文件的唯一选择点（K4/R1；一审 r13 根因 R1）：
  // 一次回答「这张卡当前的本地文件是哪一份」，有键与无键走同一条判定：
  //   当前版本身份＝每来源每页最新版本行（latestVersionRows 单一出处）。有键版认内容键；
  //   无键版认版本行 id，且本卡归属该版本的本地文件实际摘要充当他站等键共享的内容证据
  //   （P 源常态无原生摘要，GM-207）；历史版本行的文件不参与（GM-162「对应」）。
  //   relPath   本卡路径——本卡在盘行优先，其次本卡当前版首行（present=0 也算：seq 738 重下
  //             定位），最后本卡既有行；跨站不借他卡路径。
  //   localPath 当前内容可用文件——present=1；已取得（owned=1）优先，其次本卡，再次同画师
  //             等键文件（GM-207 共享只借状态与字节，不借本卡路径，seq 726）。预览本地命中
  //             （696）与资源管理器定位只认它：两处不得各自另判一份文件。
  //   statusFile 下载态行——可用文件优先（等键共享＝已下载）；无可用文件时本卡当前版行
  //             （deleted），再次等键行。旧版文件不得冒充当前版（GM-162「对应」）。
  function selectCardFile(files, pageIndex, pageVersions) {
    const current = latestVersionRows(pageVersions);
    const currentIds = new Set(current.map((version) => version.id).filter((id) => id != null));
    const currentKeys = new Set(
      current.map((version) => version.contentKey).filter((key) => key != null),
    );
    const ownFiles = files.filter((file) => fileBelongsToCard(file, pageVersions, pageIndex));
    // 无键当前版：本卡归属该版本的本地文件实际摘要，是跨站等键共享唯一可用的内容证据。
    for (const file of ownFiles) {
      if (file.versionId != null && currentIds.has(file.versionId) && file.contentKey != null) {
        currentKeys.add(file.contentKey);
      }
    }
    const verifiable = currentIds.size > 0 || currentKeys.size > 0;
    const byIdentity = (file) =>
      (file.versionId != null && currentIds.has(file.versionId)) ||
      (file.contentKey != null && currentKeys.has(file.contentKey));
    const ownCurrent = verifiable ? ownFiles.filter(byIdentity) : [];
    const ownSet = new Set(ownFiles);
    const sharedCurrent = verifiable
      ? files.filter((file) => !ownSet.has(file) && byIdentity(file))
      : [];
    const presentCurrent = [...ownCurrent, ...sharedCurrent].filter((file) => file.present === 1);
    const usable = presentCurrent.find((file) => file.owned === 1) ?? presentCurrent[0] ?? null;
    const ownRow = ownCurrent.find((file) => file.present === 1)
      ?? ownCurrent[0]
      ?? ownFiles.find((file) => file.present === 1)
      ?? ownFiles[0]
      ?? null;
    return {
      imageEvidence: {
        keys: [...currentKeys],
        saved: ownCurrent.some(file => file.present === 1),
      },
      relPath: ownRow?.rel_path ?? null,
      localPath: verifiable ? usable?.rel_path ?? null : null,
      statusFile: verifiable ? usable ?? ownCurrent[0] ?? sharedCurrent[0] ?? null : null,
    };
  }

  // 发布行保留抓取归属。个人卡、参与卡、预览和定位统一按作品的实际归属选档。
  function ownershipOf(row, sources, project = cooperation()) {
    const tags = metadataRepo.tagFactsOf(row.workId, { withSource: true });
    const facts = project(tags, row.artistId, attributionOfCard(sources));
    return { ...row, artistId:facts?.mainArtistId ?? row.artistId, facts, tags };
  }

  function cardOf(row, files, { sources, postPage, association = false }) {
    const workId = row.workId;
    const versionRows = versionRowsOf(workId);
    // 标签与分类取元数据域同一导出面（缺失＝空集），本文件不读 work_meta 列、不自行解析存储格式。
    const { tags, types: tagTypes } = row.tags;
    // 本地文件集合由调用方按 row.artist_id 先行填入（viewCards 按需缓存 listFiles）；
    // listFiles 无记录时返回 []，故「无本地文件」＝空数组，不在此处再补空（第 4 项）。
    // 页集合：distinct page_key（NULL＝单页卡，seq 646）；每页分辨率取该页首条非空事实。
    const pageKeys = pageKeysOf(versionRows);
    const pixivCount = pageKeysOf(versionRows.filter(version => version.source === 'P')).length;
    return pageKeys.map((pageKey) => {
      const pageVersions = versionRows.filter((v) => v.pageKey === pageKey);
      const resolution = pageVersions.map((v) => v.resolution).find((r) => r != null) ?? null;
      const pageIndex = pageIndexOf(pageKey);
      const selection = selectCardFile(files, pageIndex, pageVersions);
      const statusFile = selection.statusFile;
      const pageSources = pageKeys.length === 1 ? sources : sources.filter(row => pageVersions.some(version =>
        version.source === row.source && version.sourcePid === row.sourcePid));
      return {
        workId,
        artistId: row.artistId,
        pageKey,
        resolution,
        versions: pageVersions.map((version) => {
          const match = /^(\d+)x(\d+)$/i.exec(version.resolution ?? '');
          return { source: version.source, resolution: match ? { width: Number(match[1]), height: Number(match[2]) } : null };
        }),
        sources: pageSources.map(source => postPage(source, pageIndex, pixivCount)),
        tagSource: row.tags.source,
        tags,
        tagTypes,
        imageEvidence: selection.imageEvidence,
        relPath: selection.relPath,
        present: statusFile ? statusFile.present : null,
        owned: statusFile ? statusFile.owned : null,
        downloadState: downloadStateOf(statusFile),
        rotAngle: selection.localPath ? rotAngleOf(selection.localPath) : 0,
        initialSite: row.initialSite ?? 0,
        firstReleasedAt: row.firstReleasedAt ?? null,
        // 473：true＝参与关联入口（同一作品的非主作者参与画师视图），不冒充个人作品。
        association,
      };
    });
  }

  // seq 696 服务端事实 ＋ B05 M4 预览事实（方案 §5.2）：该 work「该图片页」的本地可用原图
  // （＝同一 selectCardFile 的 localPath，唯一裁决：与下载态同源，旧版文件不供预览）
  // 与该页版本行（含对应 work_source.status）。
  // pageKey 是页级唯一身份（seq 646 一页一卡；null＝单页卡）：只取该页自己的可用文件，该页无
  // 可用文件就如实返回 relPath=null（远端取图）——不回退同作品其他页、也不回退旧版。
  // 空串与 null 同指单页卡（请求边界传空值不得被当成另一页，方案观察 O-15），归一在入口一处完成。
  // versions 行键名即 failure.js#samePage 的入参契约（page_key／content_key 直取，消费方不二次映射）。
  function previewFacts(workId, pageKey = null, { admitted = false, checkOnly = false } = {}) {
    // 问题：原先无参 listReleased().find(...) 全库扫 17 万+行只为查 1 件作品；改为索引单行查询 findReleased(workId)。
    const releasedArtist = admitted
      ? artistOfAdmittedWork(workId)
      : findReleased(workId)?.artistId;
    if (releasedArtist == null) return null;
    const key = pageKey == null || pageKey === '' ? null : String(pageKey);
    const versionRows = versionRowsOf(workId);
    const pageVersions = versionRows.filter((v) => (key === null ? v.pageKey == null : v.pageKey === key));
    if (checkOnly) return pageVersions.length > 0;
    const sources = sourcesOf(workId);
    const { artistId } = ownershipOf({ workId, artistId:releasedArtist }, sources);
    const files = libraryRepo.listFiles(artistId);
    if (pageVersions.length === 0) return null; // 该页不属于此作品的已发布页集合：页身份不存在，不猜页
    const selection = selectCardFile(files, pageIndexOf(key), pageVersions);
    const projectedVersions = pageVersions.map((v) => {
      const row = sources.find((s) => s.source === v.source && s.sourcePid === v.sourcePid);
      return {
        source: v.source,
        sourcePid: v.sourcePid,
        page_key: v.pageKey,
        content_key: v.contentKey,
        status: row?.status ?? null,
        // 486：争议 P 关联随行出料，取图/封面与展示共用 display-source#isUsableSource 同一谓词。
        disputed: row?.disputed === true,
      };
    });
    return { workId, artistId, pageKey: key, relPath: selection.localPath, versions: projectedVersions };
  }

  // seq 696 定位目标＝与预览同一裁决（selection.localPath）：只定位在盘可读的原图，已删行不报
  // 成功；同键共享时与预览打开同一份字节，路径归属仍由 selection.relPath 承担（不借他卡路径）。
  function revealTarget(workId, pageKey = null) {
    const key = pageKey == null || pageKey === '' ? null : String(pageKey);
    // 问题：原先无参 listReleased().find(...) 全库扫 17 万+行只为定位 1 件作品；改为索引单行查询 findReleased(workId)。
    const row = findReleased(workId);
    if (!row) return null;
    const sources = sourcesOf(workId);
    const files = libraryRepo.listFiles(ownershipOf(row, sources).artistId);
    const pageVersions = versionRowsOf(workId).filter((v) => (key === null ? v.pageKey == null : v.pageKey === key));
    if (pageVersions.length === 0) return null;
    const selection = selectCardFile(files, pageIndexOf(key), pageVersions);
    return selection.localPath != null ? { workId, relPath: selection.localPath } : null;
  }

  // ---- M5 只读读面（§2.1 WF/REPO 增量；消费方＝SIM/RUN／WF/ORDER／DPY/COMP）----
  // 该画师已发布卡片（seq 649 卡片序列输入；可见全序与筛选由 order.js:orderKeys 承担）。
  // 473/479：个人作品视图的归属投影——
  //   ① 可信主作者已定时，作品只归主作者视图；其他已核实参与者只给关联卡（association=true）；
  //   ② 可信社团作品的参与画师视图包含该作品（479 对 473 的局部后发覆盖，正常卡）；
  //   ③ 主作者未定时不改旧行为（作品仍归发布行画师），不凭空指定主作者。
  // 归属事实全由注入的 attributionOfCard 按作品身份（多条来源行取权威归属行）提供，
  // 本文件不判可信性、不读归属表。
  // 问题：原先 artistInventory 无论调用方只需哪位画师都调无参 listReleased() 全量扫描 17 万+已发布作品并逐条解析标签与归属，
  // 导致相似度轮与瀑布流单次查询卡死主线程 18 秒以上；按 workIds 或 artistIds 范围收窄后仅投影目标画师及关联合作候选。
  function artistInventory(workIds, artistIds) {
    const project = cooperation();
    // One deferred read snapshot avoids reopening WAL for every source, tag and credit.
    const byArtist = new Map(), byPid = new Map();
    db.exec('SAVEPOINT waterfall_inventory');
    try {
      const candidates = workIds != null && typeof listReleasedByWorkIds === 'function'
        ? listReleasedByWorkIds(workIds)
        : (artistIds != null && artistIds.length > 0
          ? collectScopedReleasedRows(artistIds)
          : listReleased());
      native.inventory(candidates, workIds, (released, position) => {
        const sources = sourcesOf(released.workId);
        return { row: ownershipOf(released, sources, project), sources, position };
      }, byArtist, byPid);
    } finally {
      db.exec('RELEASE waterfall_inventory');
    }
    const societies = new Map();
    const filesCache = new Map();
    const filesOf = (id) => {
      if (!filesCache.has(id)) filesCache.set(id, libraryRepo.listFiles(id));
      return filesCache.get(id);
    };
    const pidsOf = id => {
      if (!societies.has(id)) societies.set(id, new Set(societyWorksOfArtist(id)));
      return societies.get(id);
    };
    return { byArtist, byPid, filesOf, pidsOf };
  }

  function viewCards(artistId, associationOnly, postPage, { byArtist, byPid, filesOf, pidsOf }) {
    const entries = native.candidates(artistId, associationOnly, byArtist.get(artistId) ?? [], pidsOf(artistId), byPid);
    return entries.flatMap(({ row, sources }) =>
      cardOf(row, filesOf(row.artistId), { sources, postPage, association: associationOnly }));
  }

  // 479 独立社团作品视图与画师视图同属「某范围下已发布作品的卡片选档」（683 共灭）：
  // 同一导出按范围对象分派——数字＝画师范围，{ societyId }＝社团范围；
  // 移走本地选档时两种范围一起失效，范围可信性仍只由归属事实提供。
  function cardsOf(scope, { association = false, workIds, artistIds, snapshot = load => load() } = {}) {
    const postPage = pagesForProjection();
    if (scope?.workId != null) {
      // 问题：原先单作品 cardsOf({ workId }) 调无参 listReleased().find(...) 全库扫 17 万+行；改为索引单行查询 findReleased。
      const releasedRow = findReleased(scope.workId);
      if (!releasedRow) return [];
      const sources = sourcesOf(scope.workId);
      const row = ownershipOf(releasedRow, sources);
      return cardOf(row, libraryRepo.listFiles(row.artistId), { sources, postPage });
    }
    if (scope != null && typeof scope === 'object') return societyCards(scope.societyId, postPage);
    return viewCards(scope, association, postPage, snapshot(() => artistInventory(workIds, artistIds ?? [scope])));
  }

  // 479 社团范围：该社团名下可信作品（与参与画师视图同一作品身份、同一可信谓词），
  // 每件作品只出一次；下载目标仍只经归档目标解析（不在此落盘）。
  function societyCards(societyId, postPage) {
    const pids = new Set(societyPidsOf(societyId));
    const marked = siteWorksOf(societyId);
    const out = [];
    const project = cooperation();
    for (const releasedRow of listReleased()) {
      const sources = sourcesOf(releasedRow.workId);
      const row = ownershipOf(releasedRow, sources, project);
      if (!pids.has(row.facts?.pid) && !marked(sources, row.tags)) continue;
      out.push(...cardOf(row, libraryRepo.listFiles(row.artistId), { sources, postPage }));
    }
    return out;
  }

  return { previewFacts, revealTarget, cardsOf };
}
