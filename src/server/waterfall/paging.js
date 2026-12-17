// B05 M1 逻辑分页（方案 §8.5；seq 112/113/114 服务端唯一权威实现点，§3.2-2）。
// 页容量固定 40、不可配置（G120）；常量只在此定义一次，前端不持有、不本地二次切页（§5.2）。
// 筛除项不计入页号、不形成空洞页码（G119）；先筛后分页纪律沿用 crawl/results.js 口径、
// 不复制其实现（页尺寸本批为 40、B04 成果页为 20，各自定义一次，§5.2）。

export const PAGE_SIZE = 40;

export function pageCountOf(total) {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}

// 页边界：[(p-1)*40, min(p*40, len))；末页不足 40 正常显示（seq 113）。
export function pageBounds(page, total) {
  const start = (page - 1) * PAGE_SIZE;
  return { start, end: Math.min(start + PAGE_SIZE, total) };
}

export function pageStarts(items) {
  if (!items.some(card => card.clusterSize > 1)) {
    return Array.from({ length: pageCountOf(items.length) }, (_, index) => pageBounds(index + 1, items.length).start);
  }
  const starts = [0];
  for (let index = 0; index < items.length;) {
    const size = items[index].clusterSize ?? 1;
    const used = index - starts.at(-1);
    if (used && used + size > PAGE_SIZE) starts.push(index);
    index += size;
  }
  return starts;
}

export function slicePage(items, page, starts = pageStarts(items)) {
  return items.slice(starts[page - 1] ?? items.length, starts[page]);
}

// 目标页解析（seq 114 前半）：合法页原样；超界且真实末页已确证 → 夹取到真正末页（G121）；
// 末页未确证 → 不夹取、如实报「末页暂不可确认」，不把已加载页/批次号冒充末页（§14.3）。
export function resolveTargetPage(requested, { pageCount, pageCountConfirmed }) {
  if (!Number.isInteger(requested) || requested < 1) return { page: null, reason: 'invalid_page' };
  if (requested <= pageCount) return { page: requested };
  if (pageCountConfirmed) return { page: pageCount };
  return { page: null, reason: 'last_page_unconfirmed' };
}
