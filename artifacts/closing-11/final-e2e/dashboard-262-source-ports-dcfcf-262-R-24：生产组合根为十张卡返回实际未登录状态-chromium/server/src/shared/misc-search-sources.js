// B09 seq 522（G-CAND-543 第 3 段）：三站来源目录的唯一数据源。
// 顺序与显示名只写在 misc-search-sources.json；服务端查询顺序（sources.js SOURCE_ORDER）
// 与前端逐图显示顺序（result-model.js SOURCE_IDS）都从本模块派生，两侧不再各自排序。
import entries from './misc-search-sources.json' with { type: 'json' };

const catalog = [...entries]
  .sort((a, b) => a.order - b.order)
  .map((row) => Object.freeze({ id: row.id, label: row.label, order: row.order }));

export const SOURCE_CATALOG = Object.freeze(catalog);
export const SOURCE_IDS = Object.freeze(SOURCE_CATALOG.map((source) => source.id));
export const SOURCE_LABELS = Object.freeze(Object.fromEntries(
  SOURCE_CATALOG.map((source) => [source.id, source.label]),
));
