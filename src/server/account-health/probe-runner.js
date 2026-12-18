// 探活调度执行、在途作废与审计（方案 §2.5 / §5.3）。本文件是 http-get.js 的白名单调用方之一，
// 也是时段策略(probe-plan) / 分类(probe-verdict) / 处置(human-actions) / 归并(faults) 的编排层。
// 时间算法、成功/不确定/仍未恢复判定、人工处置优先级、主待办归并都不在本文件重写（第 3 项）。
import { httpGet } from '../platform/http-get.js';
import { probeTarget } from '../platform/profile.js';
import { classifyObservation } from './probe-verdict.js';
import { applyProbeResult, recoverByProbe, autoCheckPaused } from './human-actions.js';
import {
  recordTrusted404,
  resolveIssue,
  appendVoidedAudit,
  sharedIssueId,
  HOMEPAGE_FAULT_KIND,
} from './faults.js';
import { isArchivedCheckDue, ARCHIVED_CHECK_INTERVAL_MS, planAfterCatchup } from './probe-plan.js';
import { parseRetryAfterMs } from '../platform/failure.js';

export function createProbeRunner({ repo, clock, publish, baseUrl, fetchGet = httpGet, homepageOf = () => null }) {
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
      { nowMs, settled: ctx.voided === true },
    );
    if (applied.voided) {
      // 160 M02=A / 168 K01=A：旧响应不作当前状态或新异常证据，只留「结果已作废」审计。
      // 旧请求身份与时间由 applyProbeResult 的 audit 承载，经 appendVoidedAudit 落库（单一实现）。
      const state = appendVoidedAudit(prevFaults, { ...applied.audit, kind });
      repo.putFaultState(prevFaults, state);
      return { voided: true, record };
    }

    record = applied.record; // plan 由 probe-plan.planAfterVerdict 统一推进/7 天复检/停止
    // 150/153：离线补检后的「仍未恢复」按停用以来总时长选档，不按已走档位再推一档；
    // 停用时刻取计划里的唯一持久事实 disabledAt（补检不改写它）。
    if (verdict === 'still_not_recovered' && ctx.catchup) {
      record = {
        ...record,
        plan: planAfterCatchup(record.plan, {
          disabledAtMs: record.plan.disabledAt,
          catchupDoneMs: nowMs,
        }),
      };
    }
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

  // 对已保存的同一平台同一账号主页做一次真实探活（url 由调用方按已核实主页给出；测试平台
  // 由注入 baseUrl 构造）。人工正常后 24h 冷却期内不新发专门可用性核验（167/171）。
  // 无已核实主页且平台规范形态不可得（真实域下的 Y/D）＝目标不可确认：不发请求，按不确定记录。
  async function runProbe({ accountId, platform, accountUid, kind = HOMEPAGE_FAULT_KIND }, ctx = {}) {
    const sentAt = ctx.nowMs ?? now();
    const record = repo.getRecord(accountId);
    if (autoCheckPaused(record, sentAt)) {
      return { skipped: 'cooldown', record }; // 169：到期只恢复资格，不强制到点立即探测
    }
    const version = record.version;
    const url = ctx.homepageUrl === undefined
      ? probeTarget({ platform, accountUid }, baseUrl, homepageOf)
      : ctx.homepageUrl;
    if (url === null) {
      return deliverResult(
        {
          accountId,
          version,
          verdict: 'uncertain',
          at: sentAt,
          kind,
          observation: { status: 0, reason: 'no_verified_homepage', at: sentAt },
        },
        { nowMs: sentAt, catchup: ctx.catchup },
      );
    }
    const obs = await fetchGet(url);
    // 151（SR-M3-B09）：请求发出时间只作旧请求审计（result.at）；Retry-After 秒数表示收到响应后
    // 应等待的时长，以响应接收时刻起算（RFC 9110）；时钟由注入的 clock 供耗时场景区分。
    const receivedAt = now();
    const { verdict, reason } = await classifyObservation(obs, {
      platform,
      accountUid,
      baseUrl,
      fetchGet,
      isHomepage: true,
      homepageUrl: url,
    });
    const retryAfterMs = parseRetryAfterMs(obs.headers.retryAfter, receivedAt);
    // F-07：请求在途期间账号被人工处置（含确认归档）——结果作废，不推进计划、不建故障，
    // 经 deliverResult 的唯一作废路径落审计（与归档复查同一语义）。
    // 账号状态版本落后不在此重复比较：deliverResult→applyProbeResult 以同一请求版本与当前库版本
    // 唯一判定作废（human-actions.js），编排层再判一次对结果没有独立贡献。
    if (ctx.isVoided?.(accountId)) {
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
        { nowMs: receivedAt, catchup: ctx.catchup, voided: true },
      );
    }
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
      { nowMs: receivedAt, catchup: ctx.catchup },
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
        // 171：人工正常后滚动 24 小时内暂停该账号全部专门可用性核验（与 runProbe 同一道门）。
        if (autoCheckPaused(record, nowMs)) {
          traces.push({ accountId: acc.accountId, verdict: 'cooldown' });
          continue;
        }
        const sentAt = now();
        const url = acc.homepageUrl ?? probeTarget(acc, baseUrl, homepageOf);
        if (url === null) {
          // 目标不可确认（真实域下无已核实主页的 Y/D）：不发请求、不推进任何计划。
          traces.push({ accountId: acc.accountId, verdict: 'uncertain', reason: 'no_verified_homepage' });
          continue;
        }
        const obs = await fetchGet(url);
        const { verdict } = await classifyObservation(obs, {
          platform: acc.platform,
          accountUid: acc.accountUid,
          baseUrl,
          fetchGet,
          isHomepage: true,
          homepageUrl: url,
        });
        if (ctx.isVoided?.(acc.accountId) || repo.getRecord(acc.accountId).version !== record.version) {
          // 168 / G-CAND-176：请求在途期间账号已被人工处置（含已确认归档）——本次结果作废，
          // 经 deliverResult 的唯一作废路径落审计（旧请求身份＋本次返回类别），不改状态。
          deliverResult(
            {
              accountId: acc.accountId,
              version: record.version,
              verdict,
              at: sentAt,
              observation: { status: obs.status, reason: verdict, at: sentAt },
            },
            { nowMs, voided: true },
          );
          traces.push({ accountId: acc.accountId, verdict: 'voided', result: verdict });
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
        deliverResult(
          {
            accountId: pending.accountId,
            version: pending.version,
            verdict: 'success',
            at: nowMs,
            observation: { status: 200, reason: 'success', at: nowMs },
          },
          { nowMs, voided: true },
        );
        traces.push({ accountId: pending.accountId, verdict: 'voided', result: 'success' });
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
