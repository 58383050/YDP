// 146/147/150/151/153/154/167/169/171/560 探活时间策略单元测试。
// 纯函数，领域可脱离 UI/DB 测试（第 2 项）；用例名固定含 seq（§9.1）。
// 判据回 02 原件与 rule-table 各行 plan，本文件不复述规则。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DAY_MS,
  MONTH_MS,
  RECHECK_MS,
  COOLDOWN_MS,
  ARCHIVED_CHECK_INTERVAL_MS,
  stageIntervalMs,
  cumulativeCheckDays,
  initialPlan,
  stageForElapsed,
  planAfterCatchup,
  planAfterVerdict,
  withinCooldown,
  isArchivedCheckDue,
} from '../../../src/server/account-health/probe-plan.js';

const SRC = fs.readFileSync(
  new URL('../../../src/server/account-health/probe-plan.js', import.meta.url),
  'utf8',
);
const START = 1_700_000_000_000;

test('146 相邻探活间隔 1→2→4→4→4… 第四段起永久重复、非指数递增', () => {
  const days = Array.from({ length: 7 }, (_, i) => stageIntervalMs(i) / DAY_MS);
  assert.deepEqual(days, [30, 60, 120, 120, 120, 120, 120]);
});

test('146 计时起点为人工确认停用瞬间', () => {
  const p = initialPlan(1000);
  assert.equal(p.anchorAt, 1000);
  assert.equal(p.nextDueAt - p.anchorAt, 30 * DAY_MS);
  assert.equal(p.stage, 0);
  assert.equal(p.version, 1);
});

test('146 不与补源提醒延期机制混用（PF-027/028 归 B12）', () => {
  assert.doesNotMatch(SRC, /PF-027|PF-028|补源提醒/);
});

test('147 一个月固定 30 天、段长 30/60/120；跨 2 月与闰年边界不按日历月', () => {
  assert.equal(MONTH_MS, 30 * DAY_MS);
  assert.equal(stageIntervalMs(0), 30 * DAY_MS);
  assert.equal(stageIntervalMs(1), 60 * DAY_MS);
  assert.equal(stageIntervalMs(2), 120 * DAY_MS);
  // 闰年 2 月末起算，仍是固定 30 天毫秒，不因 2 月天数变化。
  const leapFeb = Date.UTC(2024, 1, 28);
  const p = initialPlan(leapFeb);
  assert.equal(p.nextDueAt - p.anchorAt, 30 * DAY_MS);
});

test('147 无错过无异常时累计检查点 30/90/210/330/450 天', () => {
  assert.deepEqual(cumulativeCheckDays(5), [30, 90, 210, 330, 450]);
});

test('150 离线错过多个节点只补检一次、锚点重设为本次有效补检完成时刻', () => {
  const p0 = initialPlan(0);
  const doneMs = 240 * DAY_MS;
  const next = planAfterCatchup(p0, { disabledAtMs: 0, catchupDoneMs: doneMs });
  assert.equal(next.anchorAt, doneMs);
  assert.equal(next.lastVerdict, 'still_not_recovered');
  // 单次补检只产出一个新的 nextDueAt，不为每个过期节点各排一次。
  assert.equal(typeof next.nextDueAt, 'number');
  assert.equal(next.nextDueAt, doneMs + stageIntervalMs(next.stage));
});

test('151 不确定结果 7 天复检、阶段不推进、不记为已完成未恢复', () => {
  const p0 = initialPlan(0);
  const now = 30 * DAY_MS;
  const p1 = planAfterVerdict(p0, 'uncertain', now);
  assert.equal(p1.nextDueAt, now + 7 * DAY_MS);
  assert.equal(p1.stage, p0.stage);
  assert.equal(p1.lastVerdict, 'uncertain');
});

test('151 连续不确定仍每 7 天复检直到可信结论', () => {
  let p = initialPlan(0);
  let now = 30 * DAY_MS;
  for (let i = 0; i < 3; i += 1) {
    now += 7 * DAY_MS;
    p = planAfterVerdict(p, 'uncertain', now);
    assert.equal(p.nextDueAt, now + 7 * DAY_MS);
    assert.equal(p.stage, 0);
  }
});

test('151 429/节流结果不得为 7 天节奏绕开限流而缩短等待（更长等待计算属 PENDING 不填）', () => {
  // R05=A：平台 Retry-After/更长等待优先于 7 天节奏；本批不臆造「更长等待」的具体计算
  // （fill.json ev 自述待 Grill），可验面是不把不确定结果排成比 7 天更短的高频重试。
  assert.equal(RECHECK_MS, 7 * DAY_MS);
  const p = planAfterVerdict(initialPlan(0), 'uncertain', START);
  assert.ok(p.nextDueAt - START >= RECHECK_MS);
});

test('153 按停用以来总时长选档：240 天→下一档 120 天→下次第 360 天', () => {
  assert.equal(stageForElapsed(240 * DAY_MS), 3);
  const next = planAfterCatchup(initialPlan(0), { disabledAtMs: 0, catchupDoneMs: 240 * DAY_MS });
  assert.equal(next.nextDueAt, 360 * DAY_MS);
  assert.notEqual(next.nextDueAt, 240 * DAY_MS + 30 * DAY_MS); // 不从 30 天重启
});

test('153 补检不确定不推进阶段（G-CAND-156 优先）', () => {
  const p = planAfterVerdict(initialPlan(0), 'uncertain', 30 * DAY_MS);
  assert.equal(p.stage, 0);
});

test('154 首次 30 天从右键确认停用瞬间起算，不取写库成功时刻', () => {
  const confirmMs = 1000;
  const writeMs = confirmMs + 5000;
  const p = initialPlan(confirmMs);
  assert.equal(p.anchorAt, confirmMs);
  assert.notEqual(p.anchorAt, writeMs);
  assert.equal(p.nextDueAt, confirmMs + 30 * DAY_MS);
});

test('167 人工正常后连续 24 小时滚动冷却，按实际经过时长', () => {
  assert.equal(COOLDOWN_MS, 24 * 60 * 60 * 1000);
  const p = { ...initialPlan(0), normalSince: START };
  assert.equal(withinCooldown(p, START + COOLDOWN_MS - 1), true);
  assert.equal(withinCooldown(p, START + COOLDOWN_MS), false);
  assert.equal(withinCooldown({ ...p, normalSince: 0 }, START + 1000), false);
});

test('169 冷却用持久生效时刻与系统时间之差、重启后仍可判，不引入校时', () => {
  const persisted = { ...initialPlan(0), normalSince: START }; // 模拟重启后从库读回
  assert.equal(withinCooldown(persisted, START + 10 * 60 * 60 * 1000), true);
  // 纯函数模块无任何 import / Date.now / fetch：时间只由注入的 nowMs 传入，不读网络校时或自取系统时钟。
  assert.doesNotMatch(SRC, /\bimport\b|Date\.now\(|fetch\(|httpGet|ntpClient|timeSync/i);
});

test('171 24 小时到期只恢复检查资格，不强制到点立即探测', () => {
  const p = { ...initialPlan(0), normalSince: START };
  assert.equal(withinCooldown(p, START + COOLDOWN_MS), false);
  assert.doesNotMatch(SRC, /setTimeout|setInterval|forceProbe|强制探测/);
});

test('560 归档恢复检查为内置低频周期、不暴露为用户可配项', () => {
  assert.ok(ARCHIVED_CHECK_INTERVAL_MS >= 30 * DAY_MS);
  assert.equal(isArchivedCheckDue(0, ARCHIVED_CHECK_INTERVAL_MS - 1), false);
  assert.equal(isArchivedCheckDue(0, ARCHIVED_CHECK_INTERVAL_MS), true);
  assert.doesNotMatch(SRC, /loadConfig|process\.env|userConfig|settings/);
});
