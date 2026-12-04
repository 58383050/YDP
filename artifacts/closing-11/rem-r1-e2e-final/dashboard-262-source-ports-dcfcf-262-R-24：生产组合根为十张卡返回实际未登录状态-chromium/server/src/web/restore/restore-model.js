// 补回勾选纯函数（seq 805—808）：已选集合是唯一表示（身份键数组，无重复），
// 计数一律由同一集合派生，不存第二份。
// 805 默认全不勾选；806 全选只选当前筛选可见项；807 切换筛选保留已选、累计数跨筛选；
// 808 取消全选只取消可见已选，另有独立清空。
const FILTERS = Object.freeze({
  all: () => true,
  recorded: (item) => item.recorded,
  never: (item) => !item.recorded,
});

export const itemKey = (item) => `${item.workId}#${item.pageKey ?? ''}`;

export function visibleItems(items, filter) {
  return items.filter(FILTERS[filter]);
}

export function selectVisible(selected, visible) {
  const kept = new Set(selected);
  for (const item of visible) kept.add(itemKey(item));
  return [...kept];
}

export function deselectVisible(selected, visible) {
  const gone = new Set(visible.map(itemKey));
  return selected.filter((key) => !gone.has(key));
}

export function toggleItem(selected, item) {
  const key = itemKey(item);
  return selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key];
}

// 清单刷新后清单外的已选项失效（服务端只接受命中当次清单的身份）。
export function pruneSelection(selected, items) {
  const live = new Set(items.map(itemKey));
  return selected.filter((key) => live.has(key));
}

export function summaryOf(selected, visible) {
  const shown = new Set(visible.map(itemKey));
  return { total: selected.length, visibleSelected: selected.filter((key) => shown.has(key)).length };
}

// 下载请求体：按已选身份回查清单项，复合身份逐条一致（809）。
export function downloadBody(selected, items) {
  const chosen = new Set(selected);
  return { items: items.filter((item) => chosen.has(itemKey(item))).map(({ workId, pageKey }) => ({ workId, pageKey })) };
}
