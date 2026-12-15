// Konachan 适配器（G-CAND-09 seq 9；方案卷一 §1.1）。
// 作品与登录固定使用主站。公开画师索引可在首屏失败时选择独立的备用分页源。
// 正文协议与 Yande.re 同为 Moebooru（§11 行 9：同端点同解析器——解析复用 yandere.js 单一实现，
// 不建第二套）；单次 403/短暂失败不改写永久状态（走 failure 同一分类，无自动回退备用域）。

import { createMoebooruClient } from './yandere.js';

export const KONACHAN_ORIGIN = 'https://konachan.com';
export const KONACHAN_PROFILE_ORIGIN = 'https://konachan.net';

// K 的固定目标域唯一映射：客户端构造与实例验收共用本函数，不在别处再写第二份来源→域名表。
export function fixedOriginFor(source) {
  return source === 'K' ? KONACHAN_ORIGIN : null;
}

export function createKonachanClient({ headers, gallery } = {}) {
  return createMoebooruClient({ origin: KONACHAN_ORIGIN, headers, gallery });
}
