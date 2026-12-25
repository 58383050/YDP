import { createRequire } from 'node:module';
const native = createRequire(import.meta.url)('../native/projection.node');
// B05 M1 读模型编排（方案 §5.2/§8.2/§8.3；seq 649/667/112/114/115/650 服务端入口）。
// 单向链（§3.2-3）：routes → view → orderProjection（WF/ORDER）／纯函数（sort-key/snapshot）→
// repository → db；可见全序与筛选唯一权威＝order.js:orderKeys（本文件只编排不复制，
// 不保留第二套排序回退——投影是必需注入）；页尺寸唯一权威＝paging:PAGE_SIZE；
// 冻结唯一权威＝snapshot（§3.2-2，此处只编排不复制）。
// 严格/宽松模式持久化与恢复（seq 648），并在 orderKeys 内映射为下载谓词（seq 756）。

import { createSnapshotStore } from './snapshot.js';
import { pageStarts } from './paging.js';

export function createWaterfallView({ projectView, repository, siteOriginOf, orderProjection, similarityOf, selectedArtistIds, latestNewSiteWatermarkOf = null, clock = Date.now }) {
  const store = createSnapshotStore({ clock });

  // 展示来源随卡片出料（M2 接线：seq 668 来源/ID 卡片展示与 seq 2 外链构造的唯一来源
  // 事实——前端不得自行复制图片来源优先级 判定，§3.2-2）：展示来源经 B02 priority.pick（image 维）。
  // B05 M4（§5.5）：每条来源行补 siteOrigin＝平台站点事实（source_adapter.target_domain，
  // 经组合根注入的 siteOriginOf 单一读取）；origin_url 仍是内容回链，不参与站点构造。
  function sortedCards(strict, artistId = null, societyId = null, newSiteOnly = false, maxReleasedAt = null) {
    const selected = Number.isInteger(artistId) && artistId > 0 ? [artistId] : selectedArtistIds();
    const scopedArtists = societyId == null ? selected : [];
    const similarity = similarityOf?.() ?? null;
    const clustersOf = (id) => {
      if (!similarity) return [];
      if (newSiteOnly && typeof similarity.effectiveClustersOf === 'function') {
        return similarity.effectiveClustersOf(id);
      }
      const round = similarity.getLatestCompletedRound?.(id);
      return round ? similarity.listClusters(round.roundId) : [];
    };
    // 可见全序唯一出口＝orderProjection.orderKeys（WF/ORDER）：view 只消费其输出，
    // 不自行筛选/排序或按画师自排（§2.1）；簇＝该画师最新完成轮（无完成轮＝[]）。
    // 投影是必需注入（组合根与全部夹具都经 createWaterfallDomain 装配），故不留第二套排序回退。
    const ordered = orderProjection.orderKeys({
      artistIds: scopedArtists,
      clustersOf,
      dedupLinksOf: (id) => similarity?.listDedupLinks?.(id) ?? [],
      strict,
      societyId,
      newSiteOnly: newSiteOnly === true && societyId == null,
      maxReleasedAt,
    });
    const origins = new Map();
    function originOf(source) {
      if (!origins.has(source)) origins.set(source, siteOriginOf(source));
      return origins.get(source);
    }
    return native.materialize(ordered, originOf,
      (card, sources, show, tagOrigin) => ({ ...card, ...(show && { tagOrigin }), sources }),
      (row, siteOrigin) => ({ ...row, siteOrigin }));
  }

  // 建立冻结视图（GET 首次加载与 POST /refresh 共用同一编排；GM-048 只读已有数据）。
  // viewId：刷新＝发起刷新的浏览文档（该文档已不存在时返回 null，由调用方如实拒绝——不猜文档
  // 身份、不静默新建）；缺省＝GET 首次加载，新建文档。anchorWorkId：后台更新/重启恢复的锚点
  //（seq 650/651 服务端事实）——有锚点时按锚点归属页切首屏，页码与画面同源出自同一 head()
  //（F1 整改：不在返回处覆写页码）。
  function buildView({ strict, anchorWorkId, viewId = null, artistId = null, societyId = null, newSiteOnly = false, page = null } = {}) {
    const activeNewSite = newSiteOnly === true && societyId == null;
    const scopedArtists = activeNewSite
      ? (Number.isInteger(artistId) && artistId > 0 ? [artistId] : selectedArtistIds())
      : [];
    const newSiteWatermark = activeNewSite ? (latestNewSiteWatermarkOf?.(scopedArtists) ?? null) : null;
    const freeze = cards => freezeView(cards, anchorWorkId, viewId, { newSiteOnly: activeNewSite, newSiteWatermark, page });
    const args = [strict ?? null, artistId, societyId, activeNewSite, newSiteWatermark];
    return projectView ? projectView(args).then(freeze) : freeze(sortedCards(...args));
  }

  function freezeView(cards, anchorWorkId, viewId, { newSiteOnly = false, newSiteWatermark = null, page = null } = {}) {
    const starts = pageStarts(cards);
    const anchor = store.anchorByCurrent(cards, anchorWorkId, starts);
    const initialPage = anchor?.page ?? (Number.isInteger(page) && page >= 1 ? Math.min(page, starts.length) : 1);
    // 过滤模式只作用于本次排序，不存在实例级模式槽；是否重排不是本视图的事实（轮级归 runner）。
    const result = store.freeze(cards, initialPage, { viewId, starts, newSiteOnly, newSiteWatermark });
    return result && { ...result, anchor };
  }

  // 目标逻辑页（seq 114）：原子提交的「页码＋画面」载荷，或失败原因（旧页保留由调用方执行）。
  function seekPage({ viewId, version, page }) {
    return store.seek({ viewId, version, page });
  }

  // seq 696 服务端事实：定位该作品「该图片页」已下载原文件的记录路径（seq 646 一页一卡：
  // pageKey 为页级唯一身份，缺省 null＝单页卡）。不按「首个有文件」回退——那会把 p1 定位到 p0。
  function locateRevealTarget(workId, pageKey) {
    return repository.revealTarget(workId, pageKey);
  }

  function itemsOf(viewId) {
    return store.itemsOf(viewId);
  }

  return { sortedCards, buildView, seekPage, locateRevealTarget, itemsOf };
}
