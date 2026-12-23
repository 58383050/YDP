// 绑定仲裁与账号写入：人工绑定优先、自动关联只对未绑定账号、弱证据入候选队列、
// 解绑/归档/恢复的状态机（537—549、551、557—559、561）。
// 所有写表调用都经 identity/repository.js；本文件是唯一的绑定写入实现点。
import { finishCandidateReview } from './candidate-review.js';
import { PARTICIPANT } from './candidate-reads.js';
import { badRequest, conflict } from '../errors.js';
import { requireAccount, requireArtist, requireCandidate } from './account-guard.js';
import { initializeStandardName, renamePlatformAccount, syncBoundName } from './names.js';
import { detectConflicts } from './conflicts.js';
import { firstPartyOrigin } from '../platform/firstparty.js';

import { mergeEvidence, evidenceIdentity, LOCAL_WORK_EVIDENCE } from './candidate-evidence.js';
export { mergeEvidence, LOCAL_WORK_EVIDENCE };
export const EXACT_FOLDER = 'empty_folder_exact';
const STRONG_EVIDENCE_KINDS = Object.freeze(['homepage_link', 'cross_link', LOCAL_WORK_EVIDENCE.verified, EXACT_FOLDER]);

function classifyEvidence(evidence = []) {
  return evidence.some((item) => STRONG_EVIDENCE_KINDS.includes(item.kind)) ? 'strong' : 'weak';
}

// 543 / 568：勾选集合独立于抓取集合；勾选只写选择，不触发抓取（裁定三）。
export function setArtistSelection(repo, artistId, selected, exclusive = false) {
  requireArtist(repo, artistId);
  if (typeof selected !== 'boolean') throw badRequest('selected_required');
  if (exclusive && !selected) throw badRequest('exclusive_selection_requires_checked_artist');
  if (exclusive) {
    repo.transaction(() => {
      for (const id of repo.listSelection()) {
        if (id !== artistId) repo.setSelection(id, false);
      }
      repo.setSelection(artistId, true);
    });
  } else {
    repo.setSelection(artistId, selected);
  }
  return { artistId, selected: repo.isSelected(artistId) };
}

// R07：绑定后置处理唯一函数。confirm 为真时置 confirmed；仅当 status === 'confirmed' 时入集合。
function afterBind(repo, artistId, { confirm = false, enrollStartup = false } = {}) {
  if (confirm) {
    if (repo.finishIdentification(artistId)) repo.setSelection(artistId, true);
    repo.setArtistStatus(artistId, 'confirmed');
  }
  if (repo.getArtist(artistId).status === 'confirmed') repo.addFetchScope(artistId, { enrollStartup });
}

// R08：账号离开画师后的重算唯一函数。按原状态分支，不按剩余数决定身份；不删画师行。
function rebalanceArtist(repo, artistId, { restored = false } = {}) {
  const remaining = repo.countEffectiveAccounts(artistId);
  if (remaining === 0) {
    repo.setArtistStatus(artistId, 'pending_identity');   // 裁定六：归零回待识别
    repo.removeFetchScope(artistId);                      // 547：待识别不进集合
    return 0;
  }
  afterBind(repo, artistId, { confirm: restored });       // 裁定七：恢复回 confirmed 并入集合
  return remaining;                                       // 非恢复出口：原待识别保持待识别
}

// 545：新画师首次收录即登记全量任务（登记在抓取集合行；完成位在账号维度，见 account 表）。
export function registerArtist(repo, { selected = false, enrollStartup = false } = {}) {
  return repo.transaction(() => {
    const artistId = repo.createArtist({ status: 'confirmed', selected });
    afterBind(repo, artistId, { enrollStartup });
    repo.addEvent('artist_registered', `artist:${artistId}`, 'first_full_pending');
    return artistId;
  });
}

// 547 (3) / 554 (2)：人工确认身份后转正常并纳入抓取。
export function confirmArtist(repo, artistId) {
  return repo.transaction(() => {
    requireArtist(repo, artistId);
    afterBind(repo, artistId, { confirm: true });
    repo.addEvent('artist_confirmed', `artist:${artistId}`, '');
    return repo.getArtist(artistId);
  });
}

// R13a：字段有效性唯一实现。只归一化用户可填的四个业务字段，不做隐式类型转换；
// evidence/origin 是服务端参数，不参与归一化、不取自请求体。
function normalizeBindingInput({ artistId, platform, accountUid, displayName }) {
  if (
    !Number.isInteger(artistId) || artistId <= 0 ||
    typeof platform !== 'string' || platform.trim() === '' ||
    typeof accountUid !== 'string' || accountUid.trim() === ''
  ) {
    throw badRequest('binding_fields_required');
  }
  return {
    artistId,
    platform,
    accountUid,
    displayName: String(displayName ?? '').trim()
      || (firstPartyOrigin(platform) && !(platform === 'BILIBILI' && /^\d+$/.test(accountUid)) ? accountUid : ''),
  };
}

// 唯一绑定写入路径：人工入口①候选确认、入口②来源管理弹窗与强证据自动关联都走这里。
// 537 人工优先；538 自动不得改写人工绑定；539 仅未绑定账号进入自动路径；543 绑定成功即入抓取集合。
const CATALOG_LIMIT = '一个画师文件夹仅支持绑定一条类danbooru建表结果';

export function catalogConflict(repo, artistId, platform, accountUid) {
  if (repo.classifiedSources().has(platform) && repo.listAccounts(artistId).some(row =>
    row.platform === platform && row.status !== 'archived' && row.account_uid !== accountUid)) return conflict(CATALOG_LIMIT);
}

export function writeBinding(repo, input) {
  return repo.transaction(() => {
    const { artistId, platform, accountUid, displayName } = normalizeBindingInput(input);
    const { evidence = [], origin = 'manual' } = input;
    const verifiedLocal = evidence.some(item => item.kind === LOCAL_WORK_EVIDENCE.verified || item.kind === EXACT_FOLDER);
    const manualConfirmation = {
      confirm: true,
      enrollStartup: evidence.some((item) => item.kind === LOCAL_WORK_EVIDENCE.candidate),
    };
    requireArtist(repo, artistId);

    const rows = repo.listAccountsByPlatformUid(platform, accountUid);
    if (!rows.some(row => row.artist_id === artistId)) {
      const limit = catalogConflict(repo, artistId, platform, accountUid);
      if (limit) {
        if (origin === 'manual' || input.splitFrom) throw limit;
        return queueCandidate(repo, { artistId, platform, accountUid, displayName, evidence });
      }
    }
    const manual = rows.find((row) => row.binding_origin === 'manual');

    if (manual && !input.splitFrom) {
      if (origin === 'auto') {
        // 538 (3)：自动识别命中已绑定账号时跳过并留痕，不覆盖人工行。
        repo.addEvent('auto_skipped_manual', `account:${manual.id}`, `artist:${artistId}`);
        return { skipped: true, reason: 'manual_binding_exists', account: manual };
      }
      if (manual.artist_id === artistId) {
        repo.addEvent('binding_confirmed', `account:${manual.id}`, 'idempotent');
        return { skipped: false, account: manual, created: false };
      }
      // 537 (3)：人工改判到另一画师；R11c 改判事件与冲突状态无关。
      const fromArtistId = manual.artist_id;
      repo.addEvent('binding_reassigned', `account:${manual.id}`, `from:${fromArtistId} to:${artistId}`);
      repo.reassignAccount(manual.id, artistId, 'manual');
      syncBoundName(repo, fromArtistId, platform);
      syncBoundName(repo, artistId, platform);
      rebalanceArtist(repo, fromArtistId);
      afterBind(repo, artistId, manualConfirmation);
      return {
        skipped: false,
        account: repo.getAccount(manual.id),
        created: false,
        conflicts: detectConflicts(repo, { platform, accountUid }),
      };
    }

    const auto = rows[0];
    if (auto) {
      const split = input.splitFrom;
      if (origin === 'auto' && !split) {
        // 539 (1)：已进入自动绑定的账号不再进入自动写入路径。
        repo.addEvent('auto_skipped_bound', `account:${auto.id}`, `artist:${artistId}`);
        return { skipped: true, reason: 'already_bound', account: auto };
      }
      const fromArtistId = auto.artist_id;
      repo.reassignAccount(auto.id, artistId, origin, split && mergeEvidence(evidence, auto.bindingEvidence));
      if (split) repo.setAccountFirstFullDone(auto.id, false);
      if (fromArtistId !== artistId) syncBoundName(repo, fromArtistId, platform, split?.id);
      syncBoundName(repo, artistId, platform);
      rebalanceArtist(repo, fromArtistId);
      afterBind(repo, artistId, split ? { confirm: true, enrollStartup: true } : manualConfirmation);
      if (split) repo.addEvent('binding_reassigned', `account:${auto.id}`, `from:${fromArtistId} to:${artistId}`);
      else repo.addEvent('binding_confirmed', `account:${auto.id}`, 'manual_override');
      return {
        skipped: false,
        account: repo.getAccount(auto.id),
        created: false,
        conflicts: detectConflicts(repo, { platform, accountUid }),
      };
    }

    const accountId = repo.addAccount({ artistId, platform, accountUid, displayName, origin, evidence });
    if (evidence.some(item => item.kind === EXACT_FOLDER && item.wiki)) {
      repo.setSourceName(artistId, 'ywiki', displayName);
    }
    syncBoundName(repo, artistId, platform);
    // 裁定五：写入完成即按本次键判定（addAccount 后、afterBind 之前），随响应返回。
    const keyConflicts = detectConflicts(repo, { platform, accountUid });
    if (origin === 'manual') {
      afterBind(repo, artistId, { confirm: true, enrollStartup: true });
      repo.addEvent('binding_confirmed', `account:${accountId}`, 'manual');
    } else {
      afterBind(repo, artistId, { confirm: verifiedLocal, enrollStartup: true });
      repo.addEvent('binding_auto', `account:${accountId}`, 'strong_evidence');
    }
    return { skipped: false, account: repo.getAccount(accountId), created: true, conflicts: keyConflicts };
  });
}

export function queueCandidate(repo, { artistId, platform, accountUid, displayName = '', evidence = [] }) {
  const existing = repo.listArtistCandidates(artistId)
    .find((row) => row.platform === platform && row.account_uid === accountUid && row.status === 'pending');
  if (!existing) {
    const candidateId = repo.addCandidate({ artistId, platform, accountUid, displayName, evidence });
    return { strength: classifyEvidence(evidence), queued: true, candidateId, changed: true };
  }
  const merged = mergeEvidence(existing.evidence.filter(item => item.kind !== PARTICIPANT
    || !evidence.some(next => evidenceIdentity(next) === evidenceIdentity(item))), evidence);
  const name = displayName || existing.display_name;
  const changed = merged.length !== existing.evidence.length || name !== existing.display_name
    || merged.some((item, index) => item !== existing.evidence[index]);
  if (changed) repo.updateCandidate(existing.id, { displayName: name, evidence: merged });
  return { strength: classifyEvidence(merged), queued: true, candidateId: existing.id, changed };
}

// 539/540/548：强证据自动落库，弱证据只入候选队列（不写绑定表），同一账号对不重复处理。
export function autoAssociate(repo, { artistId, platform, accountUid, displayName = '', evidence = [] }) {
  const strength = classifyEvidence(evidence);
  if (strength === 'weak') {
    const result = queueCandidate(repo, { artistId, platform, accountUid, displayName, evidence });
    if (!evidence.length) finishCandidateReview(repo, artistId, platform);
    return result;
  }
  return {
    strength,
    ...writeBinding(repo, { artistId, platform, accountUid, displayName, evidence, origin: 'auto' }),
  };
}

export function createArtistFromIdentification(repo, candidates) {
  return repo.transaction(() => {
    const [first] = candidates;
    if (candidates.length === 1 && classifyEvidence(first.evidence) === 'strong') {
      // 命中已绑定账号时，由原自动绑定路径记录跳过，无需新建画师。
      const artistId = repo.listAccountsByPlatformUid(first.platform, first.accountUid)[0]?.artist_id
        ?? registerArtist(repo, { selected: true, enrollStartup: true });
      const result = autoAssociate(repo, { ...first, artistId });
      initializeStandardName(repo, artistId);
      return [result];
    }
    const artistId = repo.findPendingIdentification(candidates) ?? repo.startIdentification();
    return candidates.map((candidate) => autoAssociate(repo, { ...candidate, artistId }));
  });
}

// 548 / 入口①：人工确认弱证据候选后写绑定并留操作痕迹。
export function confirmCandidate(repo, candidateId) {
  return repo.transaction(() => {
    const candidate = requireCandidate(repo, candidateId);
    if (candidate.status !== 'pending') throw badRequest('candidate_not_pending');
    const review = candidate.evidence.find(e => e.kind === 'manual_split');
    if (review && repo.getAccount(review.accountId)?.artist_id !== candidate.artist_id) throw conflict('source_changed');
    const result = writeBinding(repo, {
      artistId: candidate.artist_id,
      platform: candidate.platform,
      accountUid: candidate.account_uid,
      displayName: candidate.display_name,
      evidence: candidate.evidence,
      origin: 'manual',
    });
    repo.setCandidateStatus(candidateId, 'confirmed');
    repo.addEvent('candidate_confirmed', `binding_candidate:${candidateId}`, `artist:${candidate.artist_id}`);
    return { candidate: repo.getCandidate(candidateId), ...result };
  });
}

// 549：否认只清候选、不自动建新画师；独立建档由用户显式选择才发生。
export function denyCandidate(repo, candidateId, { createIndependentArtist = false, targetArtistId, assignFiles } = {}) {
  return repo.transaction(() => {
    const candidate = requireCandidate(repo, candidateId);
    if (candidate.status !== 'pending') throw badRequest('candidate_not_pending');
    repo.setCandidateStatus(candidateId, 'denied');
    repo.addEvent('candidate_denied', `binding_candidate:${candidateId}`, '');
    if (!createIndependentArtist) return { denied: true, artistId: null };
    const artistId = targetArtistId ?? repo.createArtist({ selected: true });
    assignFiles?.(artistId, candidate);
    writeBinding(repo, {
      artistId,
      platform: candidate.platform,
      accountUid: candidate.account_uid,
      displayName: candidate.display_name,
      evidence: candidate.evidence,
      origin: 'manual',
    });
    initializeStandardName(repo, artistId);
    return { denied: true, artistId };
  });
}

// 542：解绑后按同一重算函数处理原画师；不触碰任何本地文件。
export function unbindAccount(repo, accountId, { recordRemoval = true, keepId } = {}) {
  return repo.transaction(() => {
    const account = repo.getAccount(accountId);
    if (!account) return { removed: false, artistId: null };
    repo.deleteAccount(accountId);
    syncBoundName(repo, account.artist_id, account.platform, keepId);
    const remaining = rebalanceArtist(repo, account.artist_id);
    if (recordRemoval) repo.recordBindingRemoval(accountId, account.artist_id, account.platform);
    return {
      removed: true,
      artistId: account.artist_id,
      remaining,
      conflicts: detectConflicts(repo, { platform: account.platform, accountUid: account.account_uid }),
    };
  });
}

// 557 (1)：永久注销只产生待确认提示，不自动归档；pending_archive 仍有效，不判定冲突。
export function requestArchive(repo, accountId) {
  return repo.transaction(() => {
    const account = requireAccount(repo, accountId);
    repo.updateAccount(accountId, { status: 'pending_archive' });
    repo.addEvent('archive_requested', `account:${accountId}`, `artist:${account.artist_id}`);
    return { account: repo.getAccount(accountId) };
  });
}

// 557 (2)(3)：归档需用户确认；归档后按同一重算函数处理原画师，并随响应返回本次键判定。
export function archiveAccount(repo, accountId, { confirmed = false } = {}) {
  return repo.transaction(() => {
    const account = requireAccount(repo, accountId);
    if (!confirmed) throw badRequest('archive_requires_confirmation');
    repo.updateAccount(accountId, { status: 'archived' });
    syncBoundName(repo, account.artist_id, account.platform);
    rebalanceArtist(repo, account.artist_id);
    repo.addEvent('archive_confirmed', `account:${accountId}`, `artist:${account.artist_id}`);
    return {
      account: repo.getAccount(accountId),
      conflicts: detectConflicts(repo, { platform: account.platform, accountUid: account.account_uid }),
    };
  });
}

// 559/561/裁定七：恢复即取消归档、账号级全量标记重置，并按有效账号数重算画师状态。
export function restoreAccount(repo, accountId) {
  return repo.transaction(() => {
    const account = requireAccount(repo, accountId);
    const limit = catalogConflict(repo, account.artist_id, account.platform, account.account_uid);
    if (limit) throw limit;
    repo.updateAccount(accountId, { status: 'active' });
    syncBoundName(repo, account.artist_id, account.platform);
    repo.setAccountFirstFullDone(accountId, 0);
    rebalanceArtist(repo, account.artist_id, { restored: true });
    repo.addEvent('archive_restored', `account:${accountId}`, `artist:${account.artist_id}`);
    return { account: repo.getAccount(accountId), artist: repo.getArtist(account.artist_id) };
  });
}

// R12：PATCH 变更分派的唯一实现（方案 L312）。状态与显示名同时出现即歧义；
// 状态值到动作只在此映射表登记，路由只保留 requireId 后的一行调用。
const ACCOUNT_CHANGES = new Map([
  ['pending_archive', (repo, accountId) => requestArchive(repo, accountId)],
  ['archived', (repo, accountId, body) =>
    archiveAccount(repo, accountId, { confirmed: body?.confirmArchive === true })],
  ['active', (repo, accountId) => restoreAccount(repo, accountId)],
]);

export function applyAccountChange(repo, accountId, body) {
  return repo.transaction(() => {
    const hasStatus = body?.status !== undefined;
    const hasDisplayName = body?.displayName !== undefined;
    if (hasStatus && hasDisplayName) throw badRequest('ambiguous_account_change');
    if (hasDisplayName) return renamePlatformAccount(repo, accountId, body.displayName);
    const change = hasStatus ? ACCOUNT_CHANGES.get(body.status) : undefined;
    if (!change) throw badRequest('no_supported_change');
    return change(repo, accountId, body);
  });
}
