// 331/332/340：来源「主/其他」判定与登记顺序的唯一权威。
// 三主来源＝正式登记 Y→P→D（各自保留身份，不合并、不改名）；其余已验收低频来源归入
// 统一「其他来源」父组。成果页与任务面（当前任务进度／最近一轮／更早历史）都只消费本模块，
// UI 不再各自过滤或重排（第 3／5 项：同一事实只表示一次）。
export const MAIN_SOURCE_KEYS = ['Y', 'P', 'D'];

// 340：登记序在前，未登记来源按来源键兜底；不按抓取时间/抓取量动态换位。
function sourceRank(key) {
  const index = MAIN_SOURCE_KEYS.indexOf(key);
  return index < 0 ? MAIN_SOURCE_KEYS.length : index;
}

// 332：主来源身份判定——只有三主来源进主卡区，其余一律进「其他来源」父组。
export function isMainSource(key) {
  return MAIN_SOURCE_KEYS.includes(key);
}

// 稳定顺序（去重）：主来源按登记序，低频来源按来源键。载荷与投影共用同一排序——
// 成果页的候选、画师组明细与 participated 摘要都调用本函数，调用方不再另写比较器
// （第 3／5 项：完整比较规则只有一处）。来源键不限定单字符，K1 与 K_1 也按同一规则定序，
// 结果不依赖仓储返回顺序（SQL BINARY 与 JS 比较不同，故必须在出口统一）。
export function orderSourceKeys(keys) {
  return [...new Set(keys)].sort(
    (a, b) => sourceRank(a) - sourceRank(b) || String(a).localeCompare(String(b)),
  );
}
