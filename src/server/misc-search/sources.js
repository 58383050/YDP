// B09 seq 522（G-CAND-543）：搜图来源顺序 321 ＝ Yande.re → IQDB → SauceNAO。
// 顺序与显示名只在共享目录 src/shared/misc-search-sources.json 表示一次；
// 本文件按目录派生查询顺序，编排层按传入数组顺序调用，不按来源 id 分支。
import { SOURCE_CATALOG } from '../../shared/misc-search-sources.js';
import { createIqdbSource } from './iqdb.js';
import { openAsBlob } from 'node:fs';

export const SOURCE_ORDER = Object.freeze(
  SOURCE_CATALOG.map(({ id, label }) => Object.freeze({ id, label })),
);

// 来源 → 现有身份域的稳定身份平台码（与 source_adapter.source 同一套 P/Y/D）。
// 只有 Yande.re 的画师 ID 是现有画师账号身份；IQDB/SauceNAO 是算法检索，无绑定身份（null）。
export const SOURCE_PLATFORM = Object.freeze({ yande: 'Y', iqdb: null, saucenao: null });

export function createDefaultSources({ iqdbEndpoint } = {}) {
  const iqdb = createIqdbSource(iqdbEndpoint);
  return SOURCE_ORDER.map(({ id }) => id === iqdb.id ? iqdb : ({
    id,
    async query(image) {
      if (!image?.url) {
        try {
          await openAsBlob(image?.path);
        } catch {
          return { sourceId: id, status: 'error', reason: 'image_unreadable', candidates: [] };
        }
      }
      return { sourceId: id, status: 'unavailable', reason: 'not_connected', candidates: [] };
    },
  }));
}
