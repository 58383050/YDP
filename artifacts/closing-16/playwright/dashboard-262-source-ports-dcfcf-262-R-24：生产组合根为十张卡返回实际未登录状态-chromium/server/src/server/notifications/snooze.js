// 补源提醒暂缓的唯一判定（seq 1 的服务端半区）：期限序列与是否仍在暂缓期。纯函数、无 IO。
// 期限按自然月：第一次 1、第二次 2、第三次及之后 4。移走本问题：暂缓到哪天与是否到期一起失效。
const MONTHS_BY_ORDINAL = [1, 2, 4];

// 自然月相加按本机日历；目标月没有同一日时落到该月最后一天（1 月 31 日＋1 个月＝2 月末）。
function addCalendarMonths(fromMs, months) {
  const target = new Date(fromMs);
  const day = target.getDate();
  target.setDate(1);
  target.setMonth(target.getMonth() + months);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return target.getTime();
}

export function nextSnooze(previousCount, fromMs) {
  const count = previousCount + 1;
  const months = MONTHS_BY_ORDINAL[Math.min(count, MONTHS_BY_ORDINAL.length) - 1];
  return { count, until: addCalendarMonths(fromMs, months) };
}

// 到达期限即不再处于暂缓期（提醒按现行规则重新显示）。
export function isSnoozed(row, nowMs) {
  return row !== null && nowMs < row.until;
}

// 缺失来源里此刻该提醒的项，以及离下一个暂缓到期还有多久（给停留在原视图的界面重取用）。
export function dueReminders(missing, rowOf, nowMs) {
  const items = [];
  let nextDueInMs = null;
  for (const platform of missing) {
    const row = rowOf(platform);
    if (!isSnoozed(row, nowMs)) {
      items.push({ platform });
      continue;
    }
    const remaining = row.until - nowMs;
    nextDueInMs = nextDueInMs === null ? remaining : Math.min(nextDueInMs, remaining);
  }
  return { items, nextDueInMs };
}
