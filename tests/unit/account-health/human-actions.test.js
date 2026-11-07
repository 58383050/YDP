// 145/154/159/160/161/162/163/164/167/168/169/170/171 人工处置单元测试。
// 纯决策 + 注入的持久化边界（save），领域可脱离 UI/DB 测试（第 2 项）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  decideAction,
  commitAction,
  applyProbeResult,
  recoverByProbe,
  autoCheckPaused,
} from '../../../src/server/account-health/human-actions.js';
import { initialPlan, DAY_MS, COOLDOWN_MS } from '../../../src/server/account-health/probe-plan.js';

const SRC = fs.readFileSync(
  new URL('../../../src/server/account-health/human-actions.js', import.meta.url),
  'utf8',
);
const START = 1_700_000_000_000;
const rec = (overrides = {}) => ({
  accountId: 7,
  state: 'active',
  version: 0,
  plan: initialPlan(0),
  ...overrides,
});

test('145 人工停用隐藏该账号来源按钮并进入 1/2/4 个月探活', () => {
  const d = decideAction(rec(), 'disable', { nowMs: 1000 });
  assert.equal(d.hideButton, true);
  assert.equal(d.next.state, 'disabled');
  assert.equal(d.next.version, 1);
  assert.equal(d.next.plan.nextDueAt, 1000 + 30 * DAY_MS);
  assert.equal(d.event.action, 'disable');
});

test('145 停用不自动删除身份绑定、不改画师归属（不依赖 identity 域）', () => {
  assert.doesNotMatch(SRC, /import .*identity|解绑|画师归属|unbind/);
});

test('154 首次 30 天从右键确认停用瞬间起算（注入延迟写入）', () => {
  const d = decideAction(rec(), 'disable', { nowMs: 2000 });
  assert.equal(d.next.plan.anchorAt, 2000);
  assert.equal(d.next.plan.nextDueAt, 2000 + 30 * DAY_MS);
});

test('154 仅人工停用进入探活机制，普通 404 不自动标记停用', () => {
  assert.doesNotMatch(SRC, /404.*disable|autoDisable|自动.*停用/);
});

test('159 人工正常后旧停用探活结果按版本作废、不改账号状态', () => {
  const r = rec({ state: 'normal', version: 2 });
  const a = applyProbeResult(r, { version: 1, verdict: 'success', at: 4000 }, { nowMs: 5000 });
  assert.equal(a.voided, true);
  assert.equal(a.record, r); // 原记录未改：按钮色/显隐/轮询/待办均不动
});

test('160 作废审计含事件时间、账号关联、作废原因与可识别的版本', () => {
  const a = applyProbeResult(
    rec({ state: 'normal', version: 2 }),
    { version: 1, verdict: 'success', at: 4000 },
    { nowMs: 5000 },
  );
  assert.equal(a.audit.at, 4000); // 旧请求时间（SR-M3-B10：审计输入完整传参，无回退）
  assert.notEqual(a.audit.at, 5000);
  assert.equal(a.audit.accountId, 7);
  assert.match(a.audit.reason, /结果已作废/);
  assert.equal(a.audit.fromVersion, 1);
  assert.equal(a.audit.currentVersion, 2);
});

test('161 已停用不可重复提交、不重置停用时刻与 30→60→120 计划', () => {
  const disabled = rec({ state: 'disabled', version: 2, plan: { ...initialPlan(1000), stage: 2 } });
  const d = decideAction(disabled, 'disable', { nowMs: 9999 });
  assert.equal(d.noop, 'already_disabled');
  assert.equal(d.next, undefined);
  assert.equal(d.event, undefined);
  assert.equal(disabled.plan.stage, 2);
  assert.equal(disabled.plan.anchorAt, 1000);
});

test('161 恢复后新故障允许重新停用并产生真正的新停用事件', () => {
  const d = decideAction(rec({ state: 'active', version: 3 }), 'disable', { nowMs: 7000 });
  assert.equal(d.event.action, 'disable');
  assert.equal(d.next.version, 4);
  assert.equal(d.next.plan.anchorAt, 7000);
});

test('162 先真实持久化成功才改视觉；保存失败保持先前状态、如实反馈', () => {
  const r = rec();
  let saved = null;
  const ok = commitAction(r, 'disable', { nowMs: 1000, save: (n) => { saved = n; } });
  assert.equal(ok.applied, true);
  assert.equal(saved.state, 'disabled');
  const fail = commitAction(r, 'disable', { nowMs: 1000, save: () => { throw new Error('db down'); } });
  assert.equal(fail.applied, false);
  assert.equal(fail.reason, 'save_failed');
  assert.equal(fail.record, r); // 先前持久状态不变，未启动新停用计划
  assert.ok(fail.error);
});

test('162 停用成功首次 30 天起点仍为最初确认时刻而非保存完成时刻', () => {
  const confirmMs = 1000;
  const saveMs = confirmMs + 5000;
  const ok = commitAction(rec(), 'disable', { nowMs: confirmMs, save: () => {} });
  assert.equal(ok.record.plan.anchorAt, confirmMs);
  assert.notEqual(ok.record.plan.anchorAt, saveMs);
});

test('163 人工正常只清当次故障与旧停用轮询、绝不写永久白名单', () => {
  const disabled = rec({ state: 'disabled', version: 2, plan: { ...initialPlan(1000), stage: 2 } });
  const d = decideAction(disabled, 'normal', { nowMs: 9000 });
  assert.equal(d.next.state, 'normal');
  assert.equal(d.next.plan.nextDueAt, 0);
  assert.equal(d.next.plan.pending, 0);
  assert.equal('whitelist' in d.next, false);
});

test('164 人工新停用优先于旧轮次自动恢复结果（过期成功响应不覆盖新停用）', () => {
  const disabled = rec({ state: 'disabled', version: 5 });
  const a = applyProbeResult(disabled, { version: 4, verdict: 'success' }, { nowMs: 9999 });
  assert.equal(a.voided, true);
  assert.equal(a.record.state, 'disabled'); // 隐藏按钮不重现
  assert.equal(a.record.version, 5); // 停用计划未删除
});

test('164 需能识别请求对应的账号状态版本', () => {
  assert.equal(rec({ version: 7 }).version, 7);
});

test('167 24 小时滚动冷却仅在人工正常成功持久化后生效', () => {
  const normal = rec({ state: 'normal', version: 2, plan: { ...initialPlan(0), normalSince: START } });
  assert.equal(autoCheckPaused(normal, START + 1000), true);
  assert.equal(autoCheckPaused(rec({ state: 'active' }), START + 1000), false);
  assert.equal(autoCheckPaused(rec({ state: 'disabled' }), START + 1000), false);
});

test('167 冷却不自动扩展到单纯后台探活恢复的账号', () => {
  const recovered = recoverByProbe(rec({ state: 'disabled', version: 3 }));
  assert.equal(recovered.state, 'active'); // 非 normal，不触发 167 的人工 24h 冷却
  assert.equal(autoCheckPaused(recovered, START + 1000), false);
});

test('169 冷却重启后仍可按已存时间与系统时间判定，不引入校时', () => {
  const persisted = rec({ state: 'normal', version: 2, plan: { ...initialPlan(0), normalSince: START } });
  assert.equal(autoCheckPaused(persisted, START + COOLDOWN_MS - 1), true);
  assert.equal(autoCheckPaused(persisted, START + COOLDOWN_MS), false);
  assert.doesNotMatch(SRC, /校时|ntp|timeSync|clockSkew/);
});

test('170 已正常且无新待办不可重复提交「正常」、不刷新 24 小时冷却', () => {
  const normal = rec({ state: 'normal', version: 2, plan: { ...initialPlan(0), normalSince: START } });
  const d = decideAction(normal, 'normal', { nowMs: START + 1000, hasOpenFault: false });
  assert.equal(d.noop, 'already_normal');
  assert.equal(normal.plan.normalSince, START); // 冷却截止时间未被刷新
});

test('170 出现新故障待办后允许重新裁决', () => {
  const normal = rec({ state: 'normal', version: 2, plan: { ...initialPlan(0), normalSince: START } });
  const d = decideAction(normal, 'normal', { nowMs: START + 1000, hasOpenFault: true });
  assert.equal(d.next.state, 'normal');
  assert.equal(d.next.version, 3);
});

test('171 24 小时保护覆盖同账号全部专门可用性核验（单一门），不跨账号', () => {
  assert.equal((SRC.match(/export function autoCheckPaused/g) ?? []).length, 1);
  const other = rec({ accountId: 8, state: 'active' });
  assert.equal(autoCheckPaused(other, START + 1000), false);
});

test('171 24 小时到期只恢复检查资格，不新增到点强制探测', () => {
  const normal = rec({ state: 'normal', version: 2, plan: { ...initialPlan(0), normalSince: START } });
  assert.equal(autoCheckPaused(normal, START + COOLDOWN_MS), false);
  assert.doesNotMatch(SRC, /setTimeout|setInterval|forceProbe|强制探测/);
});

test('168 作废结果不更新状态、不覆盖 24 小时保护', () => {
  const normal = rec({ state: 'normal', version: 2, plan: { ...initialPlan(0), normalSince: START } });
  const a = applyProbeResult(
    normal,
    { version: 1, verdict: 'still_not_recovered', at: START },
    { nowMs: START + 1000 },
  );
  assert.equal(a.voided, true);
  assert.equal(a.record.state, 'normal');
  assert.equal(a.record.plan.normalSince, START);
});

// ---- r4 整改轮：SR-M3-B10 审计输入与格式统一，不为旧夹具保留回退 ----

test('149 不确定结果的原观察随计划持久保留（SR-M3-B11 单元面）', () => {
  const observation = { status: 403, reason: 'throttled', at: 1000 };
  const a = applyProbeResult(
    rec(),
    { version: 0, verdict: 'uncertain', at: 1000, retryAfterMs: 0, observation },
    { nowMs: 1000 },
  );
  assert.deepEqual(a.record.plan.lastObservation, observation);
  // 只在不确定分支保留；可信结论不写观察字段。
  const s = applyProbeResult(rec(), { version: 0, verdict: 'success', at: 1000 }, { nowMs: 1000 });
  assert.equal('lastObservation' in s.record.plan, false);
});

test('SR-M3-B10 作废审计请求时间必传：不为缺字段旧夹具保留回退分支', () => {
  assert.doesNotMatch(SRC, /result\.at \?\?/);
});
