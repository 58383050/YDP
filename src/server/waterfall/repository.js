// B05 瀑布流卡片本地文件读模型（seq 696/726/736/738 的唯一出处）。
// 问题＝「一张卡当前的本地文件是哪一份」及其派生的展示路径、下载态、预览事实与定位目标。
// 页身份由 page-identity.js 唯一推导（seq 646 一页一卡／683 准入页），本文件只消费其导出；
// 已发布集合与作品来源事实取自 released-facts（唯一投影）；日期归 posted-at、补回归 recovery，
// 二者不因本地文件选择失效，本文件也不复制它们的判定。
// 下载状态只读 local_file（§4 不建 per-work downloaded 列）；画师勾选只读 artist_selection
// （seq 649，既有事实不复制）。

import { parseFileIdentity } from '../library/naming.js';
import { createMetadata } from '../platform/works/metadata.js';
import { pageIndexOf } from '../platform/page-key.js';
import { downloadStateOf } from '../library/download-state.js';
import { latestVersionRows } from '../platform/works/versions.js';

export function createWaterfallRepository({ db, released, libraryRepo, priority, pageIdentity, artistOfAdmittedWork, rotAngleOf = () => 0 }) {
  const { versionRowsOf, pageKeysOf } = pageIdentity;
  const metadataRepo = createMetadata(db, { priority });
  const { listReleased, sourcesOf } = released;

  // 本地文件事实匹配（seq 641/645/696/736 的数据前提）：
  // 文件名解析走 naming.js 唯一解析出处（「<作品编号>[ p<页码>] <画师名>.<格式>」真实约定）；
  // 站点身份由下载命名约定还原（D_ 前缀＝D、带 p<页码>＝P、其余单页＝Y），再与该 work
  // 同站点的 source_pid 全等、页码与卡片页号一致才算同一张卡的事实。跨站同号作品互不冒充。
  // D 站下载名保留 D_ 前缀（download/naming.js），平台 source_pid 不带前缀；仅在匹配前归一一次。
  function fileBelongsToCard(file, sources, pageIndex) {
    const identity = parseFileIdentity(file.rel_path.split('/').pop());
    if (!identity) return false;
    const site = identity.source;
    const pid = identity.sourcePid;
    const owner = sources.find((s) => s.source === site && String(s.sourcePid) === pid);
    if (!owner) return false;
    return pageIndex == null ? identity.pageIndex == null : identity.pageIndex === pageIndex;
  }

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
  function selectCardFile(files, sources, pageIndex, pageVersions) {
    const current = latestVersionRows(pageVersions);
    const currentIds = new Set(current.map((version) => version.id).filter((id) => id != null));
    const currentKeys = new Set(
      current.map((version) => version.contentKey).filter((key) => key != null),
    );
    const ownFiles = files.filter((file) => fileBelongsToCard(file, sources, pageIndex));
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
      relPath: ownRow?.rel_path ?? null,
      localPath: verifiable ? usable?.rel_path ?? null : null,
      statusFile: verifiable ? usable ?? ownCurrent[0] ?? sharedCurrent[0] ?? null : null,
    };
  }

  function cardOf(row, filesByArtist) {
    const workId = row.workId;
    const sources = sourcesOf(workId);
    const versionRows = versionRowsOf(workId);
    // 标签与分类取元数据域同一导出面（缺失＝空集），本文件不读 work_meta 列、不自行解析存储格式。
    const { tags, types: tagTypes } = metadataRepo.tagFactsOf(workId);
    // 本地文件集合由调用方按 artist_id 先行填入（cardsOf 一次 listFiles 供该画师全部行、
    // revealTarget 构造单键 Map）；listFiles 无记录时返回 []，故「无本地文件」＝
    // 键存在、值为空数组，缺键不可达，不在此处再补空（第 4 项）。
    const files = filesByArtist.get(row.artistId);
    // 页集合：distinct page_key（NULL＝单页卡，seq 646）；每页分辨率取该页首条非空事实。
    const pageKeys = pageKeysOf(versionRows);
    return pageKeys.map((pageKey) => {
      const pageVersions = versionRows.filter((v) => v.pageKey === pageKey);
      const resolution = pageVersions.map((v) => v.resolution).find((r) => r != null) ?? null;
      const pageIndex = pageIndexOf(pageKey);
      const selection = selectCardFile(files, sources, pageIndex, pageVersions);
      const statusFile = selection.statusFile;
      return {
        workId,
        artistId: row.artistId,
        pageKey,
        resolution,
        sources,
        tags,
        tagTypes,
        relPath: selection.relPath,
        present: statusFile ? statusFile.present : null,
        owned: statusFile ? statusFile.owned : null,
        downloadState: downloadStateOf(statusFile),
        rotAngle: selection.localPath ? rotAngleOf(selection.localPath) : 0,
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
  function previewFacts(workId, pageKey = null, { admitted = false } = {}) {
    const artistId = admitted
      ? artistOfAdmittedWork(workId)
      : listReleased().find((row) => row.workId === workId)?.artistId;
    if (artistId == null) return null;
    const key = pageKey == null || pageKey === '' ? null : String(pageKey);
    const files = libraryRepo.listFiles(artistId);
    const sources = sourcesOf(workId);
    const versionRows = versionRowsOf(workId);
    const pageVersions = versionRows.filter((v) => (key === null ? v.pageKey == null : v.pageKey === key));
    if (pageVersions.length === 0) return null; // 该页不属于此作品的已发布页集合：页身份不存在，不猜页
    const selection = selectCardFile(files, sources, pageIndexOf(key), pageVersions);
    const projectedVersions = pageVersions.map((v) => ({
      source: v.source,
      sourcePid: v.sourcePid,
      page_key: v.pageKey,
      content_key: v.contentKey,
      status: sources.find((s) => s.source === v.source && s.sourcePid === v.sourcePid)?.status ?? null,
    }));
    return { workId, artistId, pageKey: key, relPath: selection.localPath, versions: projectedVersions };
  }

  // seq 696 定位目标＝与预览同一裁决（selection.localPath）：只定位在盘可读的原图，已删行不报
  // 成功；同键共享时与预览打开同一份字节，路径归属仍由 selection.relPath 承担（不借他卡路径）。
  function revealTarget(workId, pageKey = null) {
    const key = pageKey == null || pageKey === '' ? null : String(pageKey);
    const row = listReleased().find((r) => r.workId === workId);
    if (!row) return null;
    const files = libraryRepo.listFiles(row.artistId);
    const sources = sourcesOf(workId);
    const pageVersions = versionRowsOf(workId).filter((v) => (key === null ? v.pageKey == null : v.pageKey === key));
    if (pageVersions.length === 0) return null;
    const selection = selectCardFile(files, sources, pageIndexOf(key), pageVersions);
    return selection.localPath != null ? { workId, relPath: selection.localPath } : null;
  }

  // ---- M5 只读读面（§2.1 WF/REPO 增量；消费方＝SIM/RUN／WF/ORDER／DPY/COMP）----
  // 该画师已发布卡片（seq 649 卡片序列输入；可见全序与筛选由 order.js:orderKeys 承担）。
  function cardsOf(artistId) {
    const files = libraryRepo.listFiles(artistId);
    return listReleased()
      .filter((row) => row.artistId === artistId)
      .flatMap((row) => cardOf(row, new Map([[artistId, files]])));
  }
  return { previewFacts, revealTarget, cardsOf };
}
