// B05 M5 瀑布流可见全序唯一实现（§2.1 WF/ORDER）：可见性判定与排序在同一函数、同一次求值内完成。
// 消费方唯一两名：① WF/VIEW:sortedCards（渲染顺序直接取本序列）；② SIM/RUN 完成前后两次求值。
// 被筛选隐藏的页不在序列中（隐藏页之间的换位不产生顺序差异）；只读 WF/REPO 与注入面，
// 不读相似域/running 轮/017 内部表；无模块级状态。

import { displaySourceOf, displayRowIndex, displayDate, imagePicker, sourcePidOf } from './display-source.js';
import { sourceRankFor, compareWorks } from './sort-key.js';
import { applyBlacklist, applyDownloadFilter, applyBoundary } from './filter.js';
import { parseBlacklistPref, WATERFALL_BLACKLIST, WATERFALL_STRICT } from '../platform/ui-pref-catalog.js';
import { clusterKey, orderWithClusters } from '../similarity/cluster.js';
import { localDuplicateGroups, projectPublications } from './publications.js';
import { STRICT_MODE } from '../../shared/display-prefs.js';
import { admitCardsByVersionResolution } from './resolution-admission.js';
import { matchesResolution } from './resolution-filter.js';
import { applyNewSiteFilter } from './new-site-filter.js';

function matchesVersion(version, filter) {
  return matchesResolution(filter, version.resolution);
}

export function createWaterfallOrder({ repository, prefs, priority, markers, postedAtOfSource, recoveryOf, ackAtOf = null }) {
  // 未显式传 strict（如 SIM/RUN 完成判定）＝按当前浏览模式，与 view 的请求面同源：
  // 视图模式唯一持久事实是 ui_pref.waterfall_strict；这里不另立来源，也不把「未传」
  // 解释成「无筛选」——那会让完成事件的 reordered 与实际可见序分叉（GM-320）。
  function orderKeys({ artistIds, clustersOf, dedupLinksOf = () => [], snapshot, strict = prefs.get(WATERFALL_STRICT) ?? STRICT_MODE.lenient, societyId = null, newSiteOnly = false, maxReleasedAt = null }) {
    const cards = [];
    const seenPages = new Set();
    // 479 独立社团作品视图：集合来自该社团的可信作品（与参与画师视图同一作品身份），
    // 不走画师个人/关联两路合并（同一作品在社团视图只出一次）。
    // 本次同步排序共用一次已发布作品投影，下一次求值重新读取。
    let inventory;
    snapshot ??= load => inventory ??= load();
    // 问题：将本次排序涉及的全部 artistIds 透传给 cardsOf，使共享 snapshot 一次性仅按目标画师范围建投影，不再全库扫 17 万+行。
    const source = societyId == null
      ? [
        ...artistIds.flatMap(artistId => repository.cardsOf(artistId, { snapshot, artistIds })),
        ...artistIds.flatMap(artistId => repository.cardsOf(artistId, { association: true, snapshot, artistIds })),
      ]
      : repository.cardsOf({ societyId });
    const imageOrder = priority.orderFor('image');
    const pick = imagePicker(imageOrder);
    for (const card of source) {
      const pageKey = clusterKey(card);
      if (seenPages.has(pageKey)) continue;
      seenPages.add(pageKey);
      const displaySource = displaySourceOf(card.sources, pick);
      const postedAt = displayDate(card.sources, displaySource, imageOrder);
      // 展示来源行下标随卡片出料：前端只按下标取行（GM-217/GM-060），不按平台重选。
      cards.push({ ...card, postedAt, displaySource, displayRowIndex: displayRowIndex(card.sources, displaySource) });
    }
    const blacklist = applyBlacklist(cards, parseBlacklistPref(prefs.get(WATERFALL_BLACKLIST)));
    const storedResolutionFilter = prefs.get('waterfall_resolution_filter');
    const resolutionFilter = storedResolutionFilter ? JSON.parse(storedResolutionFilter) : null;
    const admitted = resolutionFilter ? admitCardsByVersionResolution(blacklist, resolutionFilter) : blacklist;
    const sourceAdmitted = resolutionFilter ? admitted.map((card) => {
      const eligible = new Set((card.versions ?? []).filter((version) => matchesVersion(version, resolutionFilter)).map((version) => version.source));
      const displaySource = imageOrder.find((source) => eligible.has(source)) ?? card.displaySource;
      return { ...card, displaySource, postedAt: displayDate(card.sources, displaySource, imageOrder), displayRowIndex: displayRowIndex(card.sources, displaySource) };
    }) : admitted;
    const groups = artistIds.flatMap(id => clustersOf(id) ?? []);
    const dedupLinks = artistIds.flatMap(id => dedupLinksOf(id) ?? []);
    if (strict != null || newSiteOnly) groups.push(...localDuplicateGroups(blacklist));
    let filtered;
    if (newSiteOnly && societyId == null) {
      const acks = typeof ackAtOf === 'function' ? ackAtOf(artistIds) : null;
      filtered = applyNewSiteFilter({
        blacklist,
        sourceAdmitted,
        strict,
        groups,
        ackAtOf: (artistId) => (acks instanceof Map ? acks.get(artistId) ?? 0 : 0),
        maxReleasedAt,
      });
    } else {
      const download = applyDownloadFilter(sourceAdmitted, { strict, groups, dedupLinks });
      filtered = download;
      if (strict !== STRICT_MODE.lenient && download.length > 0) {
        const rows = typeof markers === 'function' ? markers(artistIds) : markers;
        const markerOf = (artistId, platform) =>
          rows.find((marker) => marker.artistId === artistId && marker.platform === platform);
        filtered = applyBoundary(download, { markerOf, postedAtOfSource, recoveryOf });
      }
    }
    const rankOf = sourceRankFor(imageOrder);
    const { visible, clusters } = projectPublications(filtered, groups, dedupLinks);
    const entries = visible
      .map((card) => ({
        card,
        key: {
          postedAt: card.postedAt,
          sourceRank: card.displaySource == null ? Number.MAX_SAFE_INTEGER : rankOf(card.displaySource),
          sourcePid: sourcePidOf(card.sources, card.displaySource),
          pageKey: card.pageKey,
        },
      }))
      .sort((x, y) => compareWorks(x.key, y.key));
    const entryByPage = new Map(entries.map((entry) => [clusterKey(entry.card), entry]));
    return orderWithClusters(entries, clusters, {
      postedAtOfPage: (member) => {
        const entry = entryByPage.get(clusterKey(member));
        return entry?.key.postedAt ?? null;
      },
    });
  }

  return { orderKeys };
}
