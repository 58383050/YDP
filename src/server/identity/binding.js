// 绑定仲裁与账号写入：人工绑定优先、自动关联只对未绑定账号、弱证据入候选队列、
// 解绑/归档/恢复的状态机（537—549、551、557—559、561）。
// 所有写表调用都经 identity/repository.js；本文件是唯一的绑定写入实现点。
import { badRequest } from '../errors.js';
import { requireAccount, requireArtist, requireCandidate } from './account-guard.js';
import { initializeStandardName, renamePlatformAccount, syncBoundName } from './names.js';
import { detectConflicts } from './conflicts.js';
import { firstPartyOrigin } from '../platform/firstparty.js';

// [选择] 强/弱证据阈值取内置最小可观测证据集（fill.json notes[3](3)）：
// 只有平台主页互链类证据视为强证据，其余（名称相似、同名等）一律弱证据。
// R10：策略模块私有且冻结数组，不导出、不可被进程内其它代码改写。
export const LOCAL_WORK_EVIDENCE = Object.freeze({
  verified: 'local_work_author',
  candidate: 'local_work_candidate',
});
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
export function registerArtist(repo, { selected = false } = {}) {
  return repo.transaction(() => {
    const artistId = repo.createArtist({ status: 'confirmed', selected });
    afterBind(repo, artistId);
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
    displayName: String(displayName ?? '').trim() || (firstPartyOrigin(platform) ? accountUid : ''),
  };
}

// 唯一绑定写入路径：人工入口①候选确认、入口②来源管理弹窗与强证据自动关联都走这里。
// 537 人工优先；538 自动不得改写人工绑定；539 仅未绑定账号进入自动路径；543 绑定成功即入抓取集合。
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
    const manual = rows.find((row) => row.binding_origin === 'manual');

    if (manual) {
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
      if (origin === 'auto') {
        // 539 (1)：已进入自动绑定的账号不再进入自动写入路径。
        repo.addEvent('auto_skipped_bound', `account:${auto.id}`, `artist:${artistId}`);
        return { skipped: true, reason: 'already_bound', account: auto };
      }
      // 538：仅人工操作可改写既有绑定（人工覆盖自动）。
      const fromArtistId = auto.artist_id;
      repo.reassignAccount(auto.id, artistId, 'manual');
      if (fromArtistId !== artistId) syncBoundName(repo, fromArtistId, platform);
      syncBoundName(repo, artistId, platform);
      rebalanceArtist(repo, fromArtistId);
      afterBind(repo, artistId, manualConfirmation);
      repo.addEvent('binding_confirmed', `account:${auto.id}`, 'manual_override');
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
      afterBind(repo, artistId, manualConfirmation);
      repo.addEvent('binding_confirmed', `account:${accountId}`, 'manual');
    } else {
      afterBind(repo, artistId, { confirm: verifiedLocal, enrollStartup: verifiedLocal });
      repo.addEvent('binding_auto', `account:${accountId}`, 'strong_evidence');
    }
    return { skipped: false, account: repo.getAccount(accountId), created: true, conflicts: keyConflicts };
  });
}

// 同一作品回链的身份＝source + workId + url：两个本地作品回链同一目标仍是两条事实，
// 只有同作品同 URL 才视为同一条；其余证据（主页互链、跨站链接等）按 kind + url 去重。
function evidenceIdentity(item) {
  return item.workId === undefined
    ? `${item.kind}\u0000${item.url}`
    : `${item.source}\u0000${item.workId}\u0000${item.url}`;
}

// 548：候选队列的唯一写入入口。调用方已判定「只入候选、不写绑定」，因此这里不按证据强度改走 writeBinding。
// 同一待审候选再次被观察到时合并证据：已核实的外链不得因候选先入队而丢失。
// 去重口径是身份而非等级：同一作品只保留先出现的一条，调用方把高等级证据放在前面。
export function mergeEvidence(...lists) {
  const merged = [];
  for (const list of lists) {
    for (const item of list) {
      if (!merged.some((entry) => evidenceIdentity(entry) === evidenceIdentity(item))) merged.push(item);
    }
  }
  // 缺来源的线索不能指认本地作品。相同编号和链接已有完整记录时只留完整项，
  // 不从目标 URL 推断本地平台，也不合并来自不同已知平台的作品。
  return merged.filter((item) => item.kind !== LOCAL_WORK_EVIDENCE.candidate || item.source
    || !merged.some((other) => other.source && other.workId === item.workId && other.url === item.url));
}

export function queueCandidate(repo, { artistId, platform, accountUid, displayName = '', evidence = [] }) {
  const existing = repo.listArtistCandidates(artistId)
    .find((row) => row.platform === platform && row.account_uid === accountUid && row.status === 'pending');
  if (!existing) {
    const candidateId = repo.addCandidate({ artistId, platform, accountUid, displayName, evidence });
    return { strength: classifyEvidence(evidence), queued: true, candidateId, changed: true };
  }
  const merged = mergeEvidence(existing.evidence, evidence);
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
    return queueCandidate(repo, { artistId, platform, accountUid, displayName, evidence });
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
        ?? registerArtist(repo, { selected: true });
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
export function unbindAccount(repo, accountId) {
  return repo.transaction(() => {
    const account = repo.getAccount(accountId);
    if (!account) return { removed: false, artistId: null };
    repo.deleteAccount(accountId);
    syncBoundName(repo, account.artist_id, account.platform);
    const remaining = rebalanceArtist(repo, account.artist_id);
    repo.recordBindingRemoval(accountId, account.artist_id, account.platform);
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
