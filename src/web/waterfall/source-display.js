// B06 M1 整改 r2-K2（R4-2 输出归属）：卡片来源展示的唯一输出面。
// 问题＝「卡片上显示哪条来源、哪个平台作品 ID」。选行只在服务端 waterfall/display-source.js
// 发生一次（含可用性判定），order.js 随卡片出料 displaySource＋displayRowIndex；前端只按
// 下标取行，不重判图片来源优先级、不重判行有效性、不以「该平台第一行」兜底。
// 移走本问题，sourceIdDisplay 与三类外链同时失效；下载徽标在 download-badge.js。

// 展示来源行：服务端在 waterfall/display-source.js 唯一选行点（含可用性判定）选好该行，
// 并把其下标随卡片出料（order.js displayRowIndex）。前端只按下标取行——不重判图片来源优先级、
// 不重判行有效性、不以「该平台第一行」兜底；无下标 → null。
export function displaySourceRow(card) {
  const index = card?.displayRowIndex;
  return index == null ? null : card.sources[index];
}

// 来源/ID 展示位（seq 668 沿用旧版展示位）：平台字母＋平台作品 ID。
export function sourceIdDisplay(card) {
  const row = displaySourceRow(card);
  if (!row) return null;
  return `${row.source} ${row.sourcePid}`;
}
