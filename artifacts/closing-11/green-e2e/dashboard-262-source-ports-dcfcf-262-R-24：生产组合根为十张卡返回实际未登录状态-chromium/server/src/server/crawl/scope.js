// 抓取范围决策（seq 617/624 主落点 SC，方案 §7）。
// 纯判定，不持状态、不做 SQL：事实由调用方注入（identity 只读查询经组合根接线，§3.1）。
//
// 617：日常抓取已有画师优先增量；新增画师首次全量获取历史。判定依据＝账号收录状态
// （account.first_full_done，identity 544/553/561 既有字段），不是硬编码名单；
// 账号无首次全量事实（firstFullDone 为 0/缺失）＝尚未完成首次全量 → full_history。
export function decideFetchMode(account) {
  return account?.firstFullDone ? 'incremental' : 'full_history';
}

// 624：人工全量重扫只允许对已管理的画师（绑定即入抓取集合，identity 543）；
// 未入集合＝未管理。本函数是「已管理」判定的唯一权威实现：组合根（main.js）消费它
// 注入路由层（crawl/routes.js），由路由以 400 拒绝未管理画师的提交。
export function isManaged(fetchScopeRow) {
  return fetchScopeRow != null;
}
