// /api/accounts/:id/action、/api/accounts/:id/faults 路由与账号健康域装配（方案 §2.5 / §5.1）。
// 组合点放在本文件，main.js 只注入 db / clock / publish(绑定 SSE 事件名) / baseUrl。
// 裁定三：本域写端点只改本地库；界面操作不触发网络请求（平台侧数据只来自既有记录与测试用本地假平台）。
import { badRequest, notFound } from '../errors.js';
import { createAccountHealthRepository } from './repository.js';
import { createProbeRunner } from './probe-runner.js';
import { createProbeScheduler } from './scheduler.js';
import { commitAction } from './human-actions.js';
import { faultsForAccount, faultByIssue, openFaultNotices, openIssuesFor, resolveIssue, homepageIssue } from './faults.js';
import { isArchivedCheckDue } from './probe-plan.js';
import { probeTarget } from '../platform/profile.js';

// accountOf：组合根注入的身份域账号只读面（本域不 import identity）。
// homepageOf：组合根注入的「已核实主页 URL」读取面（identity/account-homepage.js），
// 本域只按它给出的目标发请求，不自行拼装平台模板。
export function createAccountHealthServices({
  listSelection,
  db, clock, publish, baseUrl = '', fetchGet, accountOf,
  identityAccounts = () => [], archiveConfirmedOf = () => false, homepageOf = () => null,
}) {
  const repo = createAccountHealthRepository(db);
  const runner = createProbeRunner({ repo, clock, publish, baseUrl, fetchGet, homepageOf });
  // 146/148/149/150/151/153/145：生产探活调度链的装配点；启动方是 startup-jobs，触发面是本域 runDueProbes。
  // 145/560：已确认归档的账号永久退出全部自动可用性检查（与归档复查同一范围约束）。
  const scheduler = createProbeScheduler({
    listSelection,
    repo,
    runner,
    accountsOf: () => {
      const pass = {};
      return identityAccounts().filter(account => !archiveConfirmedOf(account.id, pass));
    },
    homepageUrlOf: (account) => probeTarget(account, baseUrl, homepageOf),
    // 结算时再次复核：请求在途期间被确认归档的账号，结果作废（F-07）。
    isVoided: (accountId) => archiveConfirmedOf(accountId),
    clock,
  });
  const faultNotices = () => openFaultNotices(repo.getFaultState());
  // @state-holder archived-review — 后端复查节流时间戳，唯一读写方在本工厂闭包内。
  const archivedCheckState = { lastAt: 0 };
  const nowMs = () => (clock ? clock() : Date.now());
  // 已确认归档（archive_confirmed 事件）由用户显式确认，永久退出复查；
  // pending_archive + disabled 尚未确认归档，仍按 GM-238 复查恢复。
  const isArchiveConfirmed = (accountId) => archiveConfirmedOf(accountId);
  const reviewableAccounts = () => identityAccounts()
    .filter((account) => repo.getRecord(account.id).state === 'disabled')
    .map((account) => ({
      accountId: account.id,
      platform: account.platform,
      accountUid: account.accountUid,
      lastCheckedAt: 0,
      homepageUrl: probeTarget(account, baseUrl, homepageOf),
    }));
  const isSettledDuringReview = (accountId) => isArchiveConfirmed(accountId);
  const reviewOne = async (account) => {
    if (repo.getRecord(account.id).state !== 'disabled' || isArchiveConfirmed(account.id)) {
      return { checked: 0, restored: 0 };
    }
    const at = nowMs();
    const result = await runner.checkArchivedAccounts([
      { accountId: account.id, platform: account.platform, accountUid: account.accountUid, lastCheckedAt: 0 },
    ], {
      nowMs: at,
      isVoided: (accountId) => isSettledDuringReview(accountId),
    });
    const restored = result.decisions.length;
    publish?.({ kind: 'archived-review', at, restored });
    return { checked: 1, restored };
  };
  const reviewArchivedAccounts = async () => {
    const at = nowMs();
    if (!isArchivedCheckDue(archivedCheckState.lastAt, at)) return { checked: 0 };
    const reviewable = reviewableAccounts()
      .filter((account) => !isSettledDuringReview(account.accountId));
    if (reviewable.length === 0) return { checked: 0, restored: 0 };
    archivedCheckState.lastAt = at;
    const result = await runner.checkArchivedAccounts(reviewable, {
      nowMs: at,
      batch: true,
      isVoided: (accountId) => isSettledDuringReview(accountId),
    });
    const restored = result.decisions.length;
    publish?.({ kind: 'archived-review', at, restored });
    return { checked: reviewable.length, restored };
  };
  return {
    repo, runner, clock, publish, accountOf, faultNotices,
    reviewOne,
    reviewArchivedAccounts,
    runDueProbes: scheduler.runDue,
    startProbeScheduler: scheduler.start,
  };
}

function requireId(params) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('invalid_id');
  return id;
}

export function createAccountHealthRoutes({ services }) {
  const { repo, clock, publish, accountOf, reviewOne, reviewArchivedAccounts } = services;
  const now = () => (clock ? clock() : Date.now());
  return [
    {
      method: 'POST',
      path: '/api/account-health/archived-review',
      handler: () => reviewArchivedAccounts(),
    },
    {
      method: 'POST',
      path: '/api/accounts/:id/archived-review',
      handler: async ({ params }) => {
        const id = requireId(params);
        const account = accountOf(id);
        if (!account) throw notFound('account_not_found');
        return reviewOne(account);
      },
    },
    // 145/154/161/162/163/170：人工「正常 / 停用」。先持久化，成功后才发布变更（162 M04=B）。
    {
      method: 'POST',
      path: '/api/accounts/:id/action',
      handler: ({ params, body }) => {
        const accountId = requireId(params);
        const action = body?.action;
        if (action !== 'disable' && action !== 'normal') throw badRequest('invalid_action');
        const record = repo.getRecord(accountId);
        const faultState = repo.getFaultState();
        const openIssues = openIssuesFor(faultState, accountId);
        // 163 G-CAND-170 / 172：本次人工处置只对应本域的主页故障这一个共享待办对象。
        const targetIssue = homepageIssue(accountId);
        const result = commitAction(record, action, {
          nowMs: now(),
          // 170 K03=C：「新待办」只指本次处置对应的主页故障待办；同账号此前已存在且仍保留的
          // 独立问题（如身份待确认）不构成新待办，不得借其重复提交「正常」或刷新 24 小时冷却。
          hasOpenFault: openIssues.includes(targetIssue),
          save: (next) => {
            // 163 G-CAND-170 / 172：人工合法标记正常成功保存后，仅解决本次处置对应的那一个共享
            // 故障对象（本域负责的主页故障），复用 faults.js 的 resolveIssue 单一权威实现；
            // 同账号不同故障与尚未解决的 F13 事项继续保留，不写永久白名单，日后新可信 404 仍进处理区。
            const nextFaults =
              action === 'normal' && openIssues.includes(targetIssue)
                ? resolveIssue(faultState, { issue: targetIssue, at: now() })
                : null;
            // 162：账号状态、人工动作、当次故障解决在同一持久事务中成功或回滚。
            repo.commitHumanAction({
              record: next, action, at: now(), prevFaults: faultState, nextFaults,
            });
          },
        });
        if (result.applied) {
          publish({ kind: 'account-health', accountId, change: action, at: now() });
        }
        // 162：保存失败如实反馈原因——result.error（持久化边界抛出的真实失败）经既有返回路径
        // 透传为 detail，前端据既有呈现路径显示，不 here 加工或吞掉（SR-M3-B15）。
        return {
          applied: result.applied,
          reason: result.reason ?? null,
          detail: result.error?.message ?? null,
          state: result.record.state,
          version: result.record.version,
          nextDueAt: result.record.plan.nextDueAt,
        };
      },
    },
    // 144/166/172：只读。故障归属具体账号，主待办与共享标识两处入口读同一份状态。
    {
      method: 'GET',
      path: '/api/accounts/:id/faults',
      handler: ({ params }) => {
        const accountId = requireId(params);
        return { faults: faultsForAccount(repo.getFaultState(), accountId) };
      },
    },
    // S10-2：按共享故障标识读主待办与原证据（F13 与账号按钮「详细记录」两入口同一标识）。
    {
      method: 'GET',
      path: '/api/accounts/faults/:issue',
      handler: ({ params }) => {
        const fault = faultByIssue(repo.getFaultState(), params.issue);
        const account = fault && accountOf(fault.accountId);
        if (!account) throw notFound('fault_not_found');
        return {
          issue: fault.issue,
          state: fault.state,
          platform: account.platform,
          accountUid: account.accountUid,
          displayName: account.display_name,
          events: fault.events.map(({ id, eventType, at, detail }) => ({ id, eventType, at, detail })),
        };
      },
    },
  ];
}
