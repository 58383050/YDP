// B09 seq 522（G-CAND-543）：搜图来源顺序 321 ＝ Yande.re → IQDB → SauceNAO。
// 顺序与显示名只在共享目录 src/shared/misc-search-sources.json 表示一次；
// 本文件按目录派生查询顺序，编排层按传入数组顺序调用，不按来源 id 分支。
// 生产默认来源未接入：如实返回 unavailable，不发任何网络请求。
import { SOURCE_CATALOG } from '../../shared/misc-search-sources.js';

export const SOURCE_ORDER = Object.freeze(
  SOURCE_CATALOG.map(({ id, label }) => Object.freeze({ id, label })),
);

// 来源 → 现有身份域的稳定身份平台码（与 source_adapter.source 同一套 P/Y/D）。
// 只有 Yande.re 的画师 ID 是现有画师账号身份；IQDB/SauceNAO 是算法检索，无绑定身份（null）。
export const SOURCE_PLATFORM = Object.freeze({ yande: 'Y', iqdb: null, saucenao: null });

export function createUnconnectedSources() {
  return SOURCE_ORDER.map(({ id }) => ({
    id,
    async query() {
      return { sourceId: id, status: 'unavailable', reason: 'not_connected', candidates: [] };
    },
  }));
}
