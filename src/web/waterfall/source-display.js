// B06 M1 整改 r2-K2（R4-2 输出归属）：卡片来源展示的唯一输出面。
// 问题＝「卡片显示哪条来源及其简称」。选行只在服务端 waterfall/display-source.js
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

// [选择] 长站名压到四字以内，避免挤占左上角状态。完整平台标识保留在卡片悬停提示。
const SITE_BADGE = Object.freeze({
  TWITTER: 'X', BLUESKY: 'BS', ARTSTATION: 'AS', DEVIANTART: 'DA',
  BILIBILI: 'B站', WEIBO: 'WB', NEWGROUNDS: 'NG', LOFTER: 'LOF',
  TUMBLR: 'T', MISSKEY: 'MK', SKEB: 'Skeb', PAWOO: 'PW',
});

// 来源/ID 展示位（seq 668 沿用旧版展示位）：仅显示站点简称，作品 ID 继续用于外链。
export function sourceIdDisplay(card) {
  const source = displaySourceRow(card)?.source;
  return SITE_BADGE[source] ?? source ?? null;
}
