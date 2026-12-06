// 探活调度执行、在途作废与审计（方案 §2.5 / §5.3）。本文件是 http-get.js 的白名单调用方之一，
// 也是时段策略(probe-plan) / 分类(probe-verdict) / 处置(human-actions) / 归并(faults) 的编排层。
// 时间算法、成功/不确定/仍未恢复判定、人工处置优先级、主待办归并都不在本文件重写（第 3 项）。
import { httpGet } from '../platform/http-get.js';
import { homepageUrl } from '../platform/profile.js';
import { classifyObservation } from './probe-verdict.js';
import { applyProbeResult, recoverByProbe, autoCheckPaused } from './human-actions.js';
import {
  recordTrusted404,
  resolveIssue,
  appendVoidedAudit,
  sharedIssueId,
  HOMEPAGE_FAULT_KIND,
} from './faults.js';
import { isArchivedCheckDue, ARCHIVED_CHECK_INTERVAL_MS } from './probe-plan.js';
import { parseRetryAfterMs } from '../platform/failure.js';

export function createProbeRunner({ repo, clock, publish, baseUrl, fetchGet = httpGet }) {
  const now = () => (clock ? clock() : Date.now());

  // 交回一次探活结果。version = 该请求启动时的账号状态版本；迟到结果版本落后即作废（159/160/164/168）。
  // 集成用例直接注入带旧 version 的结果来覆盖「人工状态已改变后才返回」的在途情形。
  // result.observation（不确定结果的原观察）由 runProbe 组装、经 applyProbeResult 随计划持久保留（149）。
  function deliverResult(
    { accountId, version, verdict, at, kind = HOMEPAGE_FAULT_KIND, retryAfterMs = 0, observation },
    ctx = {},
  ) {
    const nowMs = ctx.nowMs ?? now();
    let record = repo.getRecord(accountId);
    const prevFaults = repo.getFaultState();

    const applied = applyProbeResult(
      record,
      { version, verdict, at, retryAfterMs, observation },
      { nowMs },
    );
    if (applied.voided) {
      // 160 M02=A / 168 K01=A：旧响应不作当前状态或新异常证据，只留「结果已作废」审计。
      // 旧请求身份与时间由 applyProbeResult 的 audit 承载，经 appendVoidedAudit 落库（单一实现）。
      const state = appendVoidedAudit(prevFaults, { ...applied.audit, kind });
      repo.putFaultState(prevFaults, state);
      return { voided: true, record };
    }

    record = applied.record; // plan 由 probe-plan.planAfterVerdict 统一推进/7 天复检/停止
    let faults = prevFaults;
    if (verdict === 'success') {
      record = recoverByProbe(record); // 165/145：只关当次主页故障、恢复隐藏按钮、不写 normal
      faults = resolveIssue(faults, { issue: sharedIssueId({ accountId, kind }), at: nowMs });
    } else if (verdict === 'still_not_recovered') {
      // 152/166：可信主页 404/410 归并到同一主待办并留逐次事件历史。
      faults = recordTrusted404(faults, { accountId, kind, at: nowMs, trusted: true }).state;
    }
    // 149/151/173：不确定不建故障、不进人工处理；计划已排 7 天安全复检。

    repo.putRecord(record);
    repo.putFaultState(prevFaults, faults);
    // publish 由组合根注入并绑定 §5.2 的 panel-changed 事件名；域内不 import artist-panel，
    // 保持依赖单向（§3.1：account-health 只允许依赖 db / platform），事件名不在此重复。
    publish({ kind: 'account-health', accountId, change: verdict, at: nowMs });
    return { voided: false, record };
  }

  // 对已保存的同一平台同一账号主页做一次真实探活（url 由 profile.js 用注入 baseUrl 构造；
  // 测试时指向本地假平台服务的真实 socket）。人工正常后 24h 冷却期内不新发专门可用性核验（167/171）。
  async function runProbe({ accountId, platform, accountUid, kind = HOMEPAGE_FAULT_KIND }, ctx = {}) {
    const sentAt = ctx.nowMs ?? now();
    const record = repo.getRecord(accountId);
    if (autoCheckPaused(record, sentAt)) {
      return { skipped: 'cooldown', record }; // 169：到期只恢复资格，不强制到点立即探测
    }
    const version = record.version;
    const url = homepageUrl(platform, accountUid, baseUrl);
    const obs = await fetchGet(url);
    // 151（SR-M3-B09）：请求发出时间只作旧请求审计（result.at）；Retry-After 秒数表示收到响应后
    // 应等待的时长，以响应接收时刻起算（RFC 9110）；时钟由注入的 clock 供耗时场景区分。
    const receivedAt = now();
    const { verdict, reason } = await classifyObservation(obs, {
      platform,
      accountUid,
      baseUrl,
      fetchGet,
    });
    const retryAfterMs = parseRetryAfterMs(obs.headers.retryAfter, receivedAt);
    // 149（SR-M3-B11）：不确定结果的原观察（状态码/分类原因/请求时间，可区分 403 与 429 的最小集）
    // 随结果传递，由 applyProbeResult 随计划持久保留；不扩写 PENDING 的其他退避算法。
    return deliverResult(
      {
        accountId,
        version,
        verdict,
        at: sentAt,
        kind,
        retryAfterMs,
        observation: { status: obs.status, reason, at: sentAt },
      },
      { nowMs: receivedAt },
    );
  }

  // 560/PF-117：后端低频检查人工停用（health state=disabled）的账号是否恢复，确认后取消停用。
  // 检查对象由调用方从既有记录筛出（本域不 import identity）；恢复走本域 deliverResult 同一条
  // 状态写回路径（recoverByProbe），返回 { accountId, action:'unarchive' } 供调用方决定是否
  // 一并取消身份归档。永久注销归档不在此列（调用方只传人工停用账号）。
  // 周期用内置低频常量 ARCHIVED_CHECK_INTERVAL_MS，不暴露为用户可配项（notes[3](4)）；
  // 单个账号检查失败只留痕、不抛错、不影响主流程（验(3)）。
  // batch=true：响应按原批顺序探测，健康写回统一留到所有响应收齐后结算；
  // 结算前仍逐账号向调用方复核归档，命中即整条跳过（写回与 decision 都不产生）。
  async function checkArchivedAccounts(archivedAccounts, ctx = {}) {
    const nowMs = ctx.nowMs ?? now();
    const decisions = [];
    const traces = [];
    const pendingWrites = [];
    for (const acc of archivedAccounts) {
      if (!isArchivedCheckDue(acc.lastCheckedAt ?? 0, nowMs)) {
        continue;
      }
      try {
        const record = repo.getRecord(acc.accountId);
        const url = homepageUrl(acc.platform, acc.accountUid, baseUrl);
        const obs = await fetchGet(url);
        const { verdict } = await classifyObservation(obs, {
          platform: acc.platform,
          accountUid: acc.accountUid,
          baseUrl,
          fetchGet,
        });
        if (ctx.isVoided?.(acc.accountId)) {
          traces.push({ accountId: acc.accountId, verdict: 'voided' });
          continue;
        }
        if (verdict === 'success' && ctx.batch) {
          pendingWrites.push({ accountId: acc.accountId, version: record.version });
        } else if (verdict === 'success') {
          const applied = deliverResult(
            { accountId: acc.accountId, version: record.version, verdict: 'success', at: nowMs },
            { nowMs },
          );
          if (!applied.voided) decisions.push({ accountId: acc.accountId, action: 'unarchive' });
        } else traces.push({ accountId: acc.accountId, verdict });
      } catch (err) {
        traces.push({ accountId: acc.accountId, error: String(err?.message ?? err) });
      }
    }
    for (const pending of pendingWrites) {
      if (ctx.isVoided?.(pending.accountId)) {
        traces.push({ accountId: pending.accountId, verdict: 'voided' });
        continue;
      }
      const applied = deliverResult(
        { accountId: pending.accountId, version: pending.version, verdict: 'success', at: nowMs },
        { nowMs },
      );
      if (!applied.voided) decisions.push({ accountId: pending.accountId, action: 'unarchive' });
    }
    return { decisions, traces, intervalMs: ARCHIVED_CHECK_INTERVAL_MS };
  }

  return { runProbe, deliverResult, checkArchivedAccounts };
}
