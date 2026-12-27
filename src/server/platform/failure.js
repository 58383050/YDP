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

// 观测结果分类：临时故障（可退避重试，不置失效、不换正式面）/ 确认永久失效（唯一永久输入）。
// 永久输入有两个产出方，各自对应一条已成立的确认链：
// - source_confirmed_deleted：作品端点自身的来源确认删除（R-06 三条件）。
// - artist_confirmed_absent：画师存在性确认缺失（R-07 三条件：多口一致＋对照正常＋专属缺失信号已完成）。
export function classifyOutcome(outcome) {
  const TEMPORARY = new Set([
    'timeout',
    'connection',
    'read_failed',
    // 响应不是请求端点的正文（跨站或同站换路径）：按线路故障处理（R-07 第 1 步「先看网络」）。
    'wrong_endpoint',
    'http_403',
    'http_429',
    'http_401',
    // 946：单次 404 与单口缺失信号都只是「这一次取不到」，不构成永久失效；
    // 确认缺失须经多口一致后由调用方显式改传 source_confirmed_deleted。
    'http_404',
    'source_not_found',
    // 946/R-05 第 1 点：同批／同运行没有真实成功请求，确认前置条件不成立——按暂时失败等复查。
    'no_batch_success',
    'requires_login',
    'gallery_unavailable',
    'scan_missing', // 607：重扫缺项 ≠ 永久删除
  ]);
  if (outcome === 'source_confirmed_deleted' || outcome === 'artist_confirmed_absent') return 'permanent';
  if (TEMPORARY.has(outcome) || /^http_5\d\d$/.test(outcome)) return 'temporary';
  throw new Error(`unknown_outcome:${outcome}`);
}

// 通道结果 → 观测名的唯一映射（§11 行 9/10/11：解析与故障共用同一 http-get 结果与同一故障分类器）。
// 传输错误沿用 errorKind（timeout/connection/read_failed）；源站授权/限流（403/429/401）、
// 登录态（x-requires-login）与出口故障在消费侧由此区分（行 11：源站资源授权 vs 出口故障可区分）。
export function outcomeFromResponse(res, { verifyEndpoint = true } = {}) {
  // 只接受正确端点的响应：跟随重定向落到别的端点（origin 或 pathname 变了）即不产业务结论。
  if (verifyEndpoint && res.wrongEndpoint) return 'wrong_endpoint';
  if (res.errorKind) return res.errorKind;
  if (res.headers.requiresLogin) return 'requires_login';
  // 835 F-07：只有 2xx 携带 CF 挑战时才改写为受限临时故障（http_403，属既有 TEMPORARY），
  // 既不冒充登录失效清除会话，也不覆盖 403/429/5xx 的原状态码分类与 429 冷却。
  if (res.status >= 200 && res.status < 300) {
    return res.headers?.cfMitigated === 'challenge' ? 'http_403' : 'ok';
  }
  if (res.status === 403) return 'http_403';
  if (res.status === 429) return 'http_429';
  if (res.status === 401) return 'http_401';
  return `http_${res.status}`;
}

// Retry-After 接受秒数或 HTTP 日期。调用方以自己的退避下限调度。
export function retryDelayFor429(raw, now) {
  return parseRetryAfterMs(raw, now) || 60000;
}

export function parseRetryAfterMs(raw, nowMs) {
  if (!raw) return 0;
  const text = String(raw).trim();
  if (/^\d+$/.test(text)) return Number(text) * 1000;
  const atMs = Date.parse(text);
  return Number.isNaN(atMs) ? 0 : Math.max(0, atMs - nowMs);
}

// 确认门（595/598/607/608 共用）：返回该观测是否构成「确认永久失效」。
// 只有 classifyOutcome 判 permanent 的两类输入为真——置失效入口（availability.js）据此拒绝其余输入。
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
