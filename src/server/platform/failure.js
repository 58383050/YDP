// 「临时故障 vs 永久失效」判定（GM-076 seq 598 / GM-060 seq 595 确认门 / RUN-06 seq 1072 /
// GM-329 seq 613 输入侧；方案卷一 §1.1、§2.2(b)）。
// 纯判定逻辑，不持状态：状态载体在 work_source.status（§2.1），写入只经 works/availability.js。
// - 确认门（595 (2)/607 (3)/608 (1)）：只有「来源确认删除」这一输入可进入永久置失效；
//   单次未返回、临时 403/限流/网络/登录故障一律不触发换源与置失效。
// - 预览回退许可（598 (1)）：限同页来源（GM-076「同一画师同一图画内容」页级门，PF-119）；
//   页待定行（page_key=NULL 且无 content_key 对碰）不充当他页替身（§11 行 13 断言 2）。
// - 正式面不改（1072 (2)(4)）：本文件不提供任何改变正式选源的入口——正式面选源只经 priority.js。
// - 恢复无粘滞（598 (5)）：许可按行状态即时计算，无粘滞状态存储。

// 同页唯一谓词（§2.2(b)）：page_key 相等或 content_key 相等。failure/priority 同域消费。
export function samePage(a, b) {
  if (a.page_key != null && a.page_key === b.page_key) return true;
  if (a.content_key != null && a.content_key === b.content_key) return true;
  return false;
}

// 观测结果分类：临时故障（可退避重试，不置失效、不换正式面）/ 来源确认删除（唯一永久输入）。
export function classifyOutcome(outcome) {
  const TEMPORARY = new Set([
    'timeout',
    'connection',
    'read_failed',
    'http_403',
    'http_429',
    'http_401',
    'requires_login',
    'scan_missing', // 607：重扫缺项 ≠ 永久删除
  ]);
  if (outcome === 'source_confirmed_deleted') return 'permanent';
  if (TEMPORARY.has(outcome) || /^http_5\d\d$/.test(outcome)) return 'temporary';
  throw new Error(`unknown_outcome:${outcome}`);
}

// 通道结果 → 观测名的唯一映射（§11 行 9/10/11：解析与故障共用同一 http-get 结果与同一故障分类器）。
// 传输错误沿用 errorKind（timeout/connection/read_failed）；源站授权/限流（403/429/401）、
// 登录态（x-requires-login）与出口故障在消费侧由此区分（行 11：源站资源授权 vs 出口故障可区分）。
export function outcomeFromResponse(res) {
  if (res.errorKind) return res.errorKind;
  if (res.headers.requiresLogin) return 'requires_login';
  if (res.status === 403) return 'http_403';
  if (res.status === 429) return 'http_429';
  if (res.status === 401) return 'http_401';
  if (res.status >= 200 && res.status < 300) return 'ok';
  return `http_${res.status}`;
}

// 确认门（595/598/607/608 共用）：返回该观测是否构成「来源确认删除」。
// 除 source_confirmed_deleted 外一切输入恒 false——置失效入口（availability.js）据此拒绝。
export function isConfirmedDeletion(outcome) {
  return classifyOutcome(outcome) === 'permanent';
}

// 预览回退许可（598 (1)/(5)；§11 行 13 断言 2/5/6）：
// failedRow＝临时失败的来源版本行（其 work_source.status 为 failed_temporary），
// candidateRow＝候选替身版本行。许可当且仅当：跨源、且与失败行同页。
// 待定行（page_key=NULL）只在其 content_key 与失败行相同时才构成同页——仅作品链接不许可。
export function previewFallbackPermitted(failedRow, candidateRow) {
  if (failedRow.source === candidateRow.source) return false; // 同源无回退意义
  return samePage(failedRow, candidateRow);
}
