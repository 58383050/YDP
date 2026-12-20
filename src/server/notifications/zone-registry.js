// 通知分区的唯一数据面（seq 1047—1053）：34 项分区、重要区固定顺序、出卡码的展示标签。
// 移走本问题：分区归属、重要区顺序与卡片文案一起失效。
// 34 码＝A01—A15、B01—B12、C01—C04、D01—D03；重要区 4（G28 点名 A01/A02/A09/A15）、
// 不入栏 12（G24/G25/G27 点名）、其余 18 项普通区。
const ZONE_OF = Object.freeze({
  A01: 'important', A02: 'important', A03: 'normal', A04: 'normal', A05: 'normal',
  A06: 'normal', A07: 'normal', A08: 'normal', A09: 'important', A10: 'normal',
  A11: 'normal', A12: 'normal', A13: 'normal', A14: 'normal', A15: 'important',
  B01: 'none', B02: 'none', B03: 'none', B04: 'normal', B05: 'none', B06: 'none',
  B07: 'none', B08: 'normal', B09: 'normal', B10: 'normal', B11: 'normal', B12: 'normal',
  C01: 'none', C02: 'none', C03: 'none', C04: 'normal',
  D01: 'none', D02: 'none', D03: 'none',
});

// G29（seq 1053）：重要区自上而下的固定视觉顺序；不改变任何后台处理优先级。
export const IMPORTANT_ORDER = Object.freeze(['A02', 'A01', 'A15', 'A09']);

// [选择] 34 项盘点码之外的人工待办以其规则编号作卡片码，不并入 ZONE_OF（34 项计数不变）：
//   S10-2 普通人工审核待办；G499 作品归属／来源冲突待核（G-CAND-499/520 指定重要区）；
//   G174  已可靠确认的账号故障主待办（G-CAND-174 复用既有 F13 路径）；
//   G199  异常筛选本次新进入画师的提示（G-CAND-196/199/203；客户端产生，见 shell/exception-notice.js）。
// 替代方案：借用某个原件未给出含义的 A 码——等于臆造语义。
const RULE_ZONES = Object.freeze({ 'S10-2': 'normal', G499: 'important', G174: 'normal', G199: 'normal', misc_search_source_failed: 'normal', misc_search_no_evidence: 'normal' });
export const ACCOUNT_FAULT_CODE = 'G174';

const ATTRIBUTION_REVIEW_KINDS = Object.freeze(['work_owner_pending', 'source_conflict']);

// 审核事项按种类归卡：专项待核进重要区，其余进普通待办。
export function reviewCodeOf(kind) {
  return ATTRIBUTION_REVIEW_KINDS.includes(kind) ? 'G499' : 'S10-2';
}

// 文案唯一源。只给聚合器会出卡的码；原件未给出含义或尚无提供方的码不预置文案。
const LABELS = Object.freeze({
  A01: '相似度检索',
  A02: '登录已失效，需要重新登录',
  A03: '有待处理的注销账号',
  A04: '账号关联待确认',
  A06: '可疑图片待审核',
  A09: '管理数据损坏待选备份',
  A15: '历史标记点计算部分失败',
  B04: '抓取失败',
  C04: '下载等待网络恢复',
  'S10-2': '人工审核待办',
  G499: '作品归属／来源冲突待核',
  G174: '账号主页故障待处理',
  G199: '新增待确认画师',
  misc_search_source_failed: '杂图反查来源失败',
  misc_search_no_evidence: '杂图反查无证据',
});

export function zoneOf(code) {
  return RULE_ZONES[code] ?? ZONE_OF[code];
}

export function labelOf(code) {
  return LABELS[code];
}

export function notificationRank(code) {
  if (zoneOf(code) !== 'important') return IMPORTANT_ORDER.length + 1;
  const fixed = IMPORTANT_ORDER.indexOf(code);
  return fixed < 0 ? IMPORTANT_ORDER.length : fixed;
}
