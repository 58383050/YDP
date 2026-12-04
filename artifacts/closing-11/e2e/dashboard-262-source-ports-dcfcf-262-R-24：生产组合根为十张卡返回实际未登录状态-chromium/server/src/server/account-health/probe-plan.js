// 探活时间策略唯一实现点（方案 §3.2 纪律 2 / §11）：改探活间隔、档位、锚点、离线补检重排、
// 7 天复检节奏、24 小时冷却、归档复查周期只动本文件；纯函数，领域可脱离 UI/DB 测试。
// 判据回 02 与 rule-table 各行 plan，本文件不复述规则。

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MONTH_MS = 30 * DAY_MS;          // 147：每月单位固定 30 天，不按日历月
export const RECHECK_MS = 7 * DAY_MS;         // 151：不确定结果每隔 7 天复检
export const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 167/169/171：人工正常后滚动 24 小时冷却

// [选择]（notes[3](4)）：归档恢复检查周期取内置低频常量、不暴露为用户可配项。
//   理由：原件未给数值且未授权设置项（seq 560 验(2)）；调度落点在 B04，本批只裁检查对象与结果语义。
//   替代方案：暴露为用户可配（原件未授权，判据相同）。该常量是落地形态，不作验收条件。
export const ARCHIVED_CHECK_INTERVAL_MS = 30 * DAY_MS; // 560：内置低频常量

// 146：相邻间隔 1→2→4→4→4…，第四段起永久重复，非 1/2/4/8 指数递增。
const STAGE_MONTHS = [1, 2, 4];

export function stageIntervalMs(stage) {
  const months = STAGE_MONTHS[Math.min(stage, STAGE_MONTHS.length - 1)];
  return months * MONTH_MS; // 147：30 / 60 / 120 天
}

// 147：无错过、无异常时累计检查点 30 / 90 / 210 / 330… 天。
export function cumulativeCheckDays(count = 5) {
  const out = [];
  let t = 0;
  for (let i = 0; i < count; i += 1) {
    t += stageIntervalMs(i) / DAY_MS;
    out.push(t);
  }
  return out;
}

// 154：首次 30 天从右键确认停用瞬间起算（不是写库成功时刻或后台首次扫描时刻）。
export function initialPlan(confirmMs) {
  return {
    version: 1,
    stage: 0,
    anchorAt: confirmMs,
    nextDueAt: confirmMs + stageIntervalMs(0),
    lastVerdict: '',
    normalSince: 0,
    pending: 0,
  };
}

// 153：按「停用以来已经过的总时间」选档，不按已完成正式检查次数重走短间隔、不从 30 天重启。
// 返回的是下一档档位；示例：停用 240 天 → 跨过 30/90/210 → 返回 3（下一档 120 天）。
export function stageForElapsed(elapsedMs) {
  let t = 0;
  let stage = 0;
  while (t + stageIntervalMs(stage) <= elapsedMs) {
    t += stageIntervalMs(stage);
    stage += 1;
  }
  return stage;
}

// 150/153：离线错过多个节点后只补检一次；补检可信且仍未恢复时按停用以来总时长选档，
// 新计时锚点为本次有效补检完成时刻（不确定结果不调用本函数，见 planAfterVerdict）。
export function planAfterCatchup(plan, { disabledAtMs, catchupDoneMs }) {
  const stage = stageForElapsed(catchupDoneMs - disabledAtMs);
  return {
    ...plan,
    stage,
    anchorAt: catchupDoneMs,
    nextDueAt: catchupDoneMs + stageIntervalMs(stage),
    lastVerdict: 'still_not_recovered',
  };
}

// 151：平台 Retry-After / 明确更长等待优先于 7 天节奏；秒数与 HTTP 日期两种格式。
// 返回等待毫秒数；无明确头、不可解析或已过期时返回 0，调用方维持 7 天默认。
export function parseRetryAfterMs(raw, nowMs) {
  if (!raw) return 0;
  const text = String(raw).trim();
  if (/^\d+$/.test(text)) return Number(text) * 1000;
  const atMs = Date.parse(text);
  return Number.isNaN(atMs) ? 0 : Math.max(0, atMs - nowMs);
}

// 149/151/156/152/148：不确定不推进阶段且 7 天复检；成功停止；仍未恢复推进档位。
// 151：有明确 Retry-After 时按其排期；取其与 7 天默认的较大值，不为 7 天节奏缩短等待。
export function planAfterVerdict(plan, verdict, nowMs, retryAfterMs = 0) {
  if (verdict === 'uncertain') {
    return { ...plan, lastVerdict: verdict, nextDueAt: nowMs + Math.max(retryAfterMs, RECHECK_MS) };
  }
  if (verdict === 'success') {
    return { ...plan, lastVerdict: verdict, nextDueAt: 0 };
  }
  const stage = plan.stage + 1;
  return {
    ...plan,
    stage,
    anchorAt: nowMs,
    nextDueAt: nowMs + stageIntervalMs(stage),
    lastVerdict: verdict,
  };
}

// 167/169/171：24 小时滚动冷却，用持久保存的生效时刻与电脑系统当前时间之差判定；
// 不对改时钟/时钟跳跃做额外校验、不引入网络校时（K02=B）。
export function withinCooldown(plan, nowMs) {
  return plan.normalSince > 0 && nowMs - plan.normalSince < COOLDOWN_MS;
}

// 560：低频周期到点判定（B04 调度消费；本批只提供检查对象与结果语义）。
export function isArchivedCheckDue(lastAtMs, nowMs) {
  return nowMs - lastAtMs >= ARCHIVED_CHECK_INTERVAL_MS;
}
