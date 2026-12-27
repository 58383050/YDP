// B05 M1 视图冻结（方案 §8.5 / [选择] P9；seq 114/115/650/672 服务端承载）。
// 冻结视图是会话内存态（viewId＋version），不落表（§4），与 crawl_round_stat.snapshot_json
// 不同事实、不复用（§4）；远处逻辑页只与同一快照版本一致，不拼接不同版本（G122）；
// 刷新＝只读已有数据重建一致性快照、原子替换（GM-048 / G122），不触发查新/重启/新一轮；
// 替换只在新快照成功建立后发生，失败时旧快照原样保留（G122）。
// 作用域＝**单个浏览文档**（G-CAND-118/119/122；方案 §5.1 把 viewId 列为 GET 与 /page 入参）：
// 每个文档各自持一份冻结快照，另一文档首次加载不撤销本文档仍合法的分页；刷新只替换
// 发起它的那个文档（同文档版本单调，旧版本 seek 仍 409）。
// 「是否重排」不属于本冻结视图：它是画师整条瀑布流的轮级事实，由 runner 完成时唯一算出并落
// similarity_round.reordered，读面见 similarity/repository.js；本文件不持、不比较任何序列。

import { PAGE_SIZE, pageStarts, slicePage, resolveTargetPage } from './paging.js';

// 同时打开的浏览文档数有限（本机顶栏页面＋少量页签）：只保留最近建立的若干份，
// 更早的文档失效后 seek/refresh 一律按 stale_view 拒绝（该视图已在页面重载时被新文档取代）。
const MAX_DOCUMENTS = 8;

export function createSnapshotStore({ clock = Date.now } = {}) {
  let nextId = 1;
  const documents = new Map(); // viewId → 该文档当前快照（插入顺序＝最近建立/刷新）

  function head(snapshot, page) {
    return {
      viewId: snapshot.viewId,
      version: snapshot.version,
      page,
      pageSize: PAGE_SIZE,
      total: snapshot.total,
      pageCount: snapshot.pageCount, // 最终页数随载荷出料（seq 118/119：前端不按当前页长度猜末页）
      totalKnown: snapshot.totalKnown,
      pageCountKnown: snapshot.pageCountKnown,
      pageCountConfirmed: snapshot.pageCountConfirmed,
      ...(snapshot.newSiteOnly ? { newSiteOnly: true, newSiteWatermark: snapshot.newSiteWatermark } : {}),
      items: slicePage(snapshot.items, page, snapshot.starts),
    };
  }

  // 建立冻结视图（首次加载与刷新共用）：对已排序全序列登记版本，原子替换该文档的快照。
  // viewId：刷新＝发起刷新的文档（必须已存在，否则 stale_view——不猜文档身份）；
  // 缺省＝首次加载，新建文档。initialPage：首屏页码——无锚点＝1；有锚点＝锚点归属页，页码与
  // 画面同源出自同一 head()（F1 整改：调用方不得另行覆写页码）。锚点页由锚点在序列中的索引推出，必 ≤ pageCount。
  // totalKnown/pageCountConfirmed＝已合法发布集合在本地（gates.releaseSet），如实为真、不冒充。
  function freeze(sortedCards, initialPage = 1, { viewId = null, starts = pageStarts(sortedCards), newSiteOnly = false, newSiteWatermark = null } = {}) {
    const existing = viewId == null ? null : documents.get(viewId);
    if (viewId != null && !existing) return null; // 该浏览文档已不存在（过期/被替换）
    const docId = existing ? existing.viewId : `wf-${nextId}-${clock()}`; // 首次加载新文档
    if (!existing) nextId += 1;
    const snapshot = {
      viewId: docId,
      version: (existing?.version ?? 0) + 1,
      total: sortedCards.length,
      totalKnown: true,
      starts,
      pageCount: starts.length,
      pageCountKnown: true,
      pageCountConfirmed: true,
      newSiteOnly: newSiteOnly === true,
      newSiteWatermark: newSiteOnly === true ? newSiteWatermark : null,
      items: sortedCards, // 冻结成员与顺序（seq 115）；页画面 seek 时按页切片
      createdAt: clock(),
    };
    documents.delete(docId); // 重新插入到队尾：Map 顺序＝最近建立/刷新
    documents.set(docId, snapshot); // 原子切换点：此前任何一步抛错都不会走到这里（旧快照保留）
    if (documents.size > MAX_DOCUMENTS) documents.delete(documents.keys().next().value);
    return head(snapshot, initialPage);
  }

  // 目标逻辑页（seq 114）：页码与画面原子提交——返回载荷同时携带已提交页码与该页画面；
  // viewId/version 不匹配该文档当前版本一律拒绝（G122 不拼不同版本；另一文档的快照不在此列）；
  // 超界按 resolveTargetPage 夹取或如实报失败（失败时不改当前页，调用方保留旧页并给原因）。
  function seek({ viewId, version, page }) {
    const snapshot = viewId == null ? null : documents.get(viewId);
    if (!snapshot || version !== snapshot.version) {
      return { ok: false, reason: 'stale_view' };
    }
    const target = resolveTargetPage(page, {
      pageCount: snapshot.pageCount,
      pageCountConfirmed: snapshot.pageCountConfirmed,
    });
    if (target.page == null) return { ok: false, reason: target.reason };
    return { ok: true, ...head(snapshot, target.page) };
  }

  // 后台更新保位（seq 650/672 前半）：以当前浏览作品为锚点，返回锚点在重建后序列中的
  // 归属页与作品 ID；锚点不在当前合法筛选视图内 → null（明确反馈，不串画师、不展示错图）。
  // GM-319 整轮重排例外（不保锚点）随 M5 SIM/RUN:reorderWholeFlow，不在此预置分支。
  function anchorByCurrent(sortedCards, anchorWorkId, starts = pageStarts(sortedCards)) {
    if (anchorWorkId == null) return null;
    const index = sortedCards.findIndex((card) => card.workId === anchorWorkId);
    if (index === -1) return null;
    return { workId: anchorWorkId, page: starts.findLastIndex(start => start <= index) + 1 };
  }

  function itemsOf(viewId) {
    if (viewId == null) return [];
    return documents.get(viewId)?.items ?? [];
  }

  return { freeze, seek, anchorByCurrent, itemsOf };
}
