// Konachan 适配器（G-CAND-09 seq 9；方案卷一 §1.1）。
// 域名白名单单一常量：目标仅 konachan.com；禁用的备用域名（本文件按判据 (1) 不书写其字面——
// 见 tools/scan-konachan-net.mjs 负向扫描：该域名在 src/ 内出现次数恒 0）不作为自动或手动
// 备用/辅助站点来源，不提供任何入口/回退。
// 正文协议与 Yande.re 同为 Moebooru（§11 行 9：同端点同解析器——解析复用 yandere.js 单一实现，
// 不建第二套）；单次 403/短暂失败不改写永久状态（走 failure 同一分类，无自动回退备用域）。

import { createMoebooruClient } from './yandere.js';

export const KONACHAN_ORIGIN = 'https://konachan.com';

// K 的固定目标域唯一映射：客户端构造与实例验收共用本函数，不在别处再写第二份来源→域名表。
export function fixedOriginFor(source) {
  return source === 'K' ? KONACHAN_ORIGIN : null;
}

export function createKonachanClient({ headers, gallery } = {}) {
  return createMoebooruClient({ origin: KONACHAN_ORIGIN, headers, gallery });
}
