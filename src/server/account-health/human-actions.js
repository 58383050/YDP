// 人工「正常 / 停用」处置的唯一实现点（方案 §3.2 纪律 2 / §11）：幂等、保存顺序、
// 状态版本优先级、24 小时冷却只在此判。纯决策 + 注入的持久化边界，领域可脱离 UI 测试。
// record: { accountId, state:'active'|'disabled'|'normal', version, plan }
import { initialPlan, planAfterVerdict, withinCooldown } from './probe-plan.js';

// 决定一次人工处置；不落库。返回 { next, event } 或 { noop }。
export function decideAction(record, action, { nowMs, hasOpenFault = false } = {}) {
  if (action === 'disable') {
    // 161 M03=C：已持久停用的同一账号不得再次提交，不重置停用时刻与 30→60→120 计划。
    if (record.state === 'disabled') return { noop: 'already_disabled' };
    const next = {
      ...record,
      state: 'disabled',
      version: record.version + 1,
      // 154 R08=A：首次 30 天从右键确认停用瞬间起算（nowMs 即确认时刻，非写库成功时刻）。
      plan: initialPlan(nowMs),
    };
    // 145：停用后隐藏该账号来源按钮、进入 1/2/4 个月探活（由 initialPlan 承载）。
    return { next, event: { action: 'disable' }, hideButton: true };
  }
  // 170 K03=C：当前已持久正常且没有新的需人工处理故障待办时，不得再次成功提交「正常」，
  // 也不得借此刷新 24 小时冷却截止时间。出现新故障待办后允许重新裁决。
  // 路由（account-health/routes.js:33）已保证进入本函数的动作只有 disable/normal：
  // disable 在上方返回，剩余唯一合法路径即 normal，领域不再重复枚举判定（SR-M3-B20）。
  if (record.state === 'normal' && !hasOpenFault) return { noop: 'already_normal' };
  const next = {
    ...record,
    state: 'normal',
    version: record.version + 1,
    plan: { ...record.plan, normalSince: nowMs, lastVerdict: '', nextDueAt: 0, pending: 0 },
  };
  // 163：只结束当次已解决故障与旧停用轮询，绝不写永久白名单；日后新可信 404 仍进处理区。
  // 159/168：版本推进 + pending 清零使旧在途探活结果作废（见 applyProbeResult）。
  return { next, event: { action: 'normal' }, hideButton: false };
}

// 162 M04=B：先真实持久化，成功后才把新 record 作为已生效状态返回（调用方据此改按钮色/显隐）；
// 保存失败保持先前已持久状态、如实反馈、不启动新的停用计划。save 为注入的持久化边界，失败抛错。
export function commitAction(record, action, { nowMs, hasOpenFault, save }) {
  const decided = decideAction(record, action, { nowMs, hasOpenFault });
  if (decided.noop) return { applied: false, reason: decided.noop, record };
  try {
    save(decided.next);
  } catch (err) {
    return { applied: false, reason: 'save_failed', record, error: err };
  }
  return { applied: true, record: decided.next };
}

// 159/160/164/168：旧轮次/旧状态下启动的探活结果按状态版本作废，仅作审计，
// 不改状态、按钮色、显隐、轮询或人工待办。164 T02=A：人工新停用优先于旧轮次自动恢复结果。
// settled=true：调用方已用同一权威事实确认该账号在请求在途期间被人工处置（例如已确认归档），
// 即便账号健康版本号未变（归档确认只改身份域账号状态），该结果同样作废、只留审计。
// 审计输入（result.at / result.version）由调用方完整给出（产品路径 runProbe/deliverResult 恒传），
// 不为缺字段调用保留回退（SR-M3-B10）。
export function applyProbeResult(record, result, { nowMs, settled = false } = {}) {
  if (result.version !== record.version || settled) {
    return {
      voided: true,
      record,
      // 160 M02=A / 168 K01=A：审计带旧请求时间（result.at）与旧请求身份（发出时/当前状态版本），
      // 由组合层交给 appendVoidedAudit 落库，不只留在本返回对象里。
      audit: {
        at: result.at,
        accountId: record.accountId,
        reason: '结果已作废/因人工状态已改变而无效',
        result: result.verdict,
        fromVersion: result.version,
        currentVersion: record.version,
      },
    };
  }
  const next = {
    ...record,
    plan: planAfterVerdict(record.plan, result.verdict, nowMs, result.retryAfterMs),
  };
  // 149：不确定结果的原观察随计划持久保留（状态码/分类原因/请求时间），重启后可读回（SR-M3-B11）；
  // 只在既有 plan 持久化职责内追加，不建第二套观察存储。
  if (result.verdict === 'uncertain') {
    next.plan = { ...next.plan, lastObservation: result.observation };
  }
  return { voided: false, record: next };
}

// 165 T03=A / 145：后台可靠探活确认原账号主页恢复，只关闭该次主页不可用故障、恢复隐藏按钮；
// 不写 normal（不触发 167 的人工 24h 冷却，冷却不自动扩展到单纯后台探活恢复的账号），
// 不授予永久豁免（163）；其它独立来源归属/作品/人工待办由 faults.js 保持，不在此清理。
export function recoverByProbe(record) {
  // 计划字段（lastVerdict/nextDueAt/pending）由 applyProbeResult → probe-plan.planAfterVerdict
  // 统一计算，避免同一事实两处表示（第 3/5 项）；本函数只切状态与版本。
  return { ...record, state: 'active', version: record.version + 1 };
}

// 167/169/171/K04=B：人工正常后滚动 24 小时内，暂停该账号新发起的全部「专门账号可用性核验」
// （主页探活与账号级来源可用性/有效性核查共用这一道门）；不扩散到同画师其他账号/平台，
// 也不暂停正常作品抓取、详情/列表读取、合法下载。24 小时到期只恢复检查资格，不强制到点立即探测。
export function autoCheckPaused(record, nowMs) {
  return record.state === 'normal' && withinCooldown(record.plan, nowMs);
}
