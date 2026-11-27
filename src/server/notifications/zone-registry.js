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

// [选择] S10-2（seq 1103）人工审核待办不在 34 项盘点码内：以其规则编号作卡片码、归普通区，
// 不并入 ZONE_OF（34 项计数不变）。替代方案：借用某个原件未给出含义的 A 码——等于臆造语义。
export const REVIEW_CODE = 'S10-2';

// 文案唯一源。只给本批聚合器会出卡的码；原件未给出含义或尚无提供方的码不预置文案。
const LABELS = Object.freeze({
  A02: '登录已失效，需要重新登录',
  A03: '有待处理的注销账号',
  A04: '账号关联待确认',
  A06: '可疑图片待审核',
  A15: '历史标记点计算部分失败',
  B04: '抓取失败',
  C04: '下载等待网络恢复',
  [REVIEW_CODE]: '人工审核待办',
});

export function zoneOf(code) {
  return code === REVIEW_CODE ? 'normal' : ZONE_OF[code];
}

export function labelOf(code) {
  return LABELS[code];
}
