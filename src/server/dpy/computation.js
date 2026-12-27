// B05 M5 DPY 编排（GM-040/045/122/123/184/185）：确认后展开勾选集、逐画师/平台独立处理、
// 全账号门槛落 marker；逐账号历史事实由 accountBoundaryOf 注入（未就位不构造本编排）。

import { boundaryOf, allAccountsSucceeded } from './marker.js';
import { selectedFirst } from '../platform/artist-priority.js';

export function createDpyComputation({ repository, identityRepo, pagesOf, postedAtOf, accountBoundaryOf }) {
  function accountsOfTarget({ artistId, platform }) {
    return identityRepo.listAccounts(artistId)
      .filter((account) => account.platform === platform)
      .map((account) => account.accountUid);
  }

  function boundaryOfWork({ artistId, platform, anchorPostedAt }) {
    return boundaryOf({ anchorPostedAt, pages: pagesOf({ artistId, source: platform }) });
  }

  // 首次计算与恢复共用的唯一目标执行职责：按当前账号全集补结果、结算、完成时落 marker。
  function executeTarget({ computationId, target }) {
    const known = new Map((target.accounts ?? []).map((account) => [account.accountUid, account]));
    const accountResults = [];
    for (const accountUid of accountsOfTarget(target)) {
      const recorded = known.get(accountUid);
      if (recorded?.ok === true || recorded?.ok === 1) {
        accountResults.push({ accountUid, ok: true, reason: recorded.reason ?? null });
        continue;
      }
      let ok = false;
      let reason = null;
      try {
        const outcome = accountBoundaryOf({
          artistId: target.artistId,
          platform: target.platform,
          accountUid,
          anchorPostedAt: target.anchorPostedAt,
        });
        ok = outcome.ok === true;
        reason = outcome.reason ?? null;
      } catch (err) {
        reason = String(err?.message ?? err);
      }
      repository.recordAccountResult({
        computationId, artistId: target.artistId, platform: target.platform, accountUid, ok, reason,
      });
      accountResults.push({ accountUid, ok, reason });
    }
    const succeeded = allAccountsSucceeded(accountResults);
    const boundary = boundaryOfWork(target);
    // 目标级结算隔离：每个 target 一次独立事务；无边界目标只结算自身，不影响同批其他目标。
    const settled = repository.settleTarget({
      computationId,
      artistId: target.artistId,
      platform: target.platform,
      status: succeeded ? 'completed' : accountResults.some((result) => result.ok) ? 'partial' : 'failed',
      boundaryWorkId: succeeded ? boundary?.workId ?? null : null,
    });
    return {
      artistId: target.artistId,
      platform: target.platform,
      status: settled.applied ? (succeeded ? 'completed' : accountResults.some((result) => result.ok) ? 'partial' : 'failed') : 'superseded',
      failedAccountUids: accountResults.filter((result) => !result.ok).map((result) => result.accountUid),
    };
  }

  function expandTargets({ anchorPostedAt, selection }) {
    const targets = [];
    for (const artistId of selection) {
      // 目标只按「该画师实际绑定的平台」展开；账号全集由 executeTarget 现取（单一份事实）。
      const platforms = new Set(identityRepo.listAccounts(artistId).map((account) => account.platform));
      for (const platform of platforms) {
        targets.push({ artistId, platform, anchorPostedAt });
      }
    }
    return targets;
  }

  return {
    // 确认门槛的唯一权威＝HTTP 边界（dpy/routes.js）：本编排只做确认之后的编排，
    // 不复判上层已保证的不变量（第 4 项）。
    mark({ anchorWorkId, retryOf = null }) {
      if (accountBoundaryOf == null) throw Object.assign(new Error('dpy_account_provider_unavailable'), { status: 503 });
      const source = retryOf == null ? null : repository.getComputation(retryOf);
      if (retryOf != null && !source) throw Object.assign(new Error('computation_not_found'), { status: 400 });
      const failedTargets = source?.targets?.filter((target) => target.status === 'partial' || target.status === 'failed') ?? [];
      if (retryOf != null && failedTargets.length === 0) throw Object.assign(new Error('no_failed_targets'), { status: 400 });
      const anchorPostedAt = retryOf != null
        ? failedTargets.find((target) => target.anchorPostedAt != null)?.anchorPostedAt
        : postedAtOf(anchorWorkId);
      if (anchorPostedAt == null) throw Object.assign(new Error('anchor_date_unavailable'), { status: 422 });
      const selection = identityRepo.listSelection();
      const targets = retryOf != null
        ? failedTargets.map((target) => ({ artistId: target.artistId, platform: target.platform, anchorPostedAt }))
        : expandTargets({ anchorPostedAt, selection });
      const prepared = targets.map((target) => ({
        ...target,
        anchorWorkId,
        anchorPostedAt,
        boundary: boundaryOfWork({ artistId: target.artistId, platform: target.platform, anchorPostedAt }),
      }));
      const { computationId, decisionSeq } = repository.startComputation({
        targets: prepared.map(({ artistId, platform, anchorWorkId: workId, anchorPostedAt: at, boundary }) => ({
          artistId, platform, anchorWorkId: workId, anchorPostedAt: at, boundaryWorkId: boundary?.workId ?? null,
        })),
        retryOf,
      });
      const results = [];
      for (const target of selectedFirst(prepared, row => row.artistId, selection)) {
        results.push(executeTarget({ computationId, target }));
      }
      return { computationId, decisionSeq, results };
    },

    resume() {
      if (accountBoundaryOf == null) return;
      const running = repository.listRecoverable().flatMap(({ computationId, decisionSeq, targets }) =>
        targets.filter(row => row.status === 'running').map(target => ({ computationId, decisionSeq, target })));
      for (const { computationId, decisionSeq, target } of selectedFirst(running, row => row.target.artistId, identityRepo.listSelection())) {
        const { artistId, platform } = target;
        const verdict = repository.arbitrate({ artistId, platform, candidateSeq: decisionSeq });
        if (verdict === 'superseded') {
          repository.settleTarget({ computationId, artistId, platform, status: 'superseded' });
          continue;
        }
        executeTarget({ computationId, target });
      }
    },
  };
}
