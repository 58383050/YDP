import { onlyParticipation, PARTICIPANT } from './candidate-reads.js';
import { firstPartyOrigin } from '../platform/firstparty.js';
import { autoAssociate, LOCAL_WORK_EVIDENCE, mergeEvidence, queueCandidate } from './binding.js';
import { independentWorkCount } from './cross-source-evidence.js';

// 同一作品回链只保留最高等级一条：本轮已核实的 local_work_author 放在旧证据之前，
// mergeEvidence 按 source + workId + url 去重，同作品的旧 local_work_candidate 随之淘汰；
// 不同本地作品回链同一目标 URL 是不同作品身份，各自保留。
function promoteEvidence(current, historical) {
  return mergeEvidence(
    current.map((item) => item.kind === LOCAL_WORK_EVIDENCE.candidate
      ? { ...item, kind: LOCAL_WORK_EVIDENCE.verified } : item),
    historical,
  );
}

// 仅用于本地作品的补强。保留标签中的标点、数字与内部符号，不做子串匹配。
function corroboratesName(name, samples, results) {
  const key = (value) => (value ?? '').normalize('NFKC').trim()
    .replace(/(?:\p{Extended_Pictographic}\uFE0F?\s*)+$/u, '').trim().toLowerCase();
  const expected = key(name);
  return /[\p{L}\p{N}]/u.test(expected)
    && new Set(samples.map((work) => work.contentKey).filter(Boolean)).size >= 2
    && results.every(({ candidates }) => candidates.length === 1 && key(candidates[0].displayName) === expected);
}

// 旧待办只有在每条回链均被核实为参与署名时，才不构成另一条归属证据。
function verifiedParticipation(row, samples, results) {
  const facts = row.evidence.filter(e => e.kind !== 'catalog_tag');
  return facts.length > 0 && facts.every(e => e.kind === LOCAL_WORK_EVIDENCE.candidate
    && samples.some((work, i) => work.source === e.source && work.id === e.workId
      && results[i].workUrl === e.url && results[i].participants?.some(c => c.accountUid === row.account_uid)));
}

// 同站目录反查和本地作品各自找到不同有效账号时，一并仲裁，不能按批次顺序抢先写入。
export function includeFolderEvidence(batches, folders) {
  for (const folder of folders) {
    const local = batches.find(batch => batch.source === folder.source);
    if (!local || !folder.results.length || !local.results.some(result => result.candidates.length)) {
      batches.push(folder);
      continue;
    }
    local.folder = folder.folder;
    local.samples.push(...folder.samples);
    local.results.push(...folder.results);
    local.targets = [...(local.targets ?? []), ...folder.targets];
    local.sufficient = false;
  }
}

export function reconcileSource(
  repo, libraryRepo, artistId,
  { source, samples, targets = [], results, sufficient = true, directOnly, profile, folder, formerId },
  existing, link, retry, alreadyBound,
) {
  const candidates = new Map();
  const groups = new Map();
  const directCount = samples.length - targets.length;
  // P 批先仲裁。账号冲突、人工否认或未能绑定时，不借 Y 页外链反向确认。
  const owners = profile && repo.listAccounts(artistId).filter(a => a.platform === 'P');
  const corroborated = owners?.length === 1 && owners[0].status === 'active' && owners[0].account_uid === profile.uid;
  if (formerId) {
    const former = repo.getName(formerId);
    if (!corroborated || former?.artist_id !== artistId || !['former', 'current'].includes(former.kind)
      || former.is_falsified || former.name !== folder.displayName) return false;
  }
  if (folder) candidates.set(folder.accountUid, folder);
  let verified = sufficient || corroborated;
  for (const [index, result] of results.entries()) {
    // 单作多标签（别名/合绘）不再一票否决：同一作品解析出的账号仍须唯一；
    // 跨作品的同账号共识由下方 consensus 承担（用户 2026-12-06 CLOSING-27）。
    verified &&= !result.retry && result.outcome === 'ok' && result.candidates.length === 1
      && result.candidates[0].strength === 'strong';
    for (const candidate of result.candidates) {
      const { accountUid } = candidate;
      const evidence = candidates.get(accountUid)?.evidence
        ?? candidate.evidence.filter((item) => item.kind === 'catalog_tag');
      const anchor = samples[index];
      const target = index < directCount ? anchor : targets[index - directCount];
      const pairs = groups.get(accountUid) ?? [];
      pairs.push({ anchor, target, result });
      groups.set(accountUid, pairs);
      evidence.push({ kind: LOCAL_WORK_EVIDENCE.candidate, source: anchor.source, workId: anchor.id, url: result.workUrl });
      candidates.set(accountUid, { ...candidate, artistId, evidence });
    }
  }
  // Verified artist-record links join the same arbitration as work backlinks; neither
  // source may commit a Pixiv binding on its own while the other is still unresolved.
  if (link) {
    for (const [accountUid, entry] of link.candidates) {
      const prior = candidates.get(accountUid);
      groups.set(accountUid, [...(groups.get(accountUid) ?? []), ...entry.works]);
      const evidence = mergeEvidence(prior?.evidence ?? [], entry.evidence);
      candidates.set(accountUid, {
        ...(prior ?? { accountUid, artistId, platform: source }),
        artistId,
        platform: source,
        displayName: prior?.displayName || entry.displayName,
        evidence,
      });
    }
  }
  const catalog = repo.classifiedSources().has(source);
  const resolved = results.filter((result) => !result.retry && result.candidates.length === 1);
  const consensus = sufficient && resolved.length >= 2 && candidates.size === 1
    && (!catalog || independentWorkCount(groups.values().next().value) >= 2)
    && results.every((result) => !result.retry && result.candidates.length <= 1
      && (result.outcome === 'ok' || result.missingTagsOnly))
    && (results.every((result) => result.outcome === 'ok')
      || corroboratesName(repo.currentName(artistId), samples, results));
  const linked = link != null && link.candidates.size > 0;
  const known = new Map(existing.map(row => [String(row.account_uid), row]));
  let changed = false;
  let unresolved = false;
  for (const row of existing) {
    if (row.status !== 'pending' || candidates.has(row.account_uid)) continue;
    if (verifiedParticipation(row, samples, results)) {
      const evidence = row.evidence.map(item => item.kind === LOCAL_WORK_EVIDENCE.candidate
        ? { ...item, kind: PARTICIPANT } : item);
      repo.updateCandidate(row.id, { displayName: row.display_name, evidence });
      changed = true;
    } else if (!onlyParticipation(row.evidence)) unresolved = true;
  }
  const multiple = !firstPartyOrigin(source) && (candidates.size > 1 || unresolved || alreadyBound);
  const removed = repo.hasBindingRemoval(artistId, source);
  const independentIds = new Set();
  for (const [uid, pairs] of groups) {
    if (independentWorkCount(pairs) >= 2 && pairs.every(({ result }) =>
      !result.retry && result.outcome === 'ok' && result.candidates.length === 1)) independentIds.add(uid);
  }
  // 本站首位署名分歧可由后续独立作品消解。跨站矛盾和未核完的初查仍须保留。
  const uniqueLocal = !directOnly && !targets.length && !folder && results.every(r => !r.retry);
  const allowIndependent = !catalog || (!unresolved && independentIds.size === 1
    && (candidates.size === 1 || uniqueLocal));
  const pending = [];
  let bound = false;
  for (const [accountUid, candidate] of candidates) {
    const row = known.get(accountUid);
    if (row && row.status !== 'pending') continue;
    const accounts = repo.listAccountsByPlatformUid(source, accountUid);
    if ((formerId && accounts.length) || accounts.some(account => account.artist_id === artistId)) continue;
    const pairs = groups.get(accountUid) ?? [];
    // 每个 UID 独立核算本轮作品。无关请求缺失不撤销已核实的署名；
    // 单作、主页等依赖整批无冲突的证据仍须等回链和画师页查完。
    const independent = allowIndependent && independentIds.has(accountUid);
    const unanimous = !multiple && !retry && !link?.retry && (verified || consensus || linked);
    if (!removed && (independent || unanimous) && !accounts.length && pairs.every(({ anchor, target }) => {
      if (anchor) {
        const owners = libraryRepo.artistIdsForWork(anchor);
        if (owners.size !== 1 || !owners.has(artistId)) return false;
        if (anchor === target) return true;
      }
      const other = libraryRepo.artistIdsForWork(target);
      return other.size === 0 || (other.size === 1 && other.has(artistId));
    })) {
      if (corroborated && !multiple) candidate.evidence.push({ kind: 'cross_link', url: profile.url });
      const evidence = promoteEvidence(candidate.evidence, row?.evidence ?? []);
      const { created, changed: queued } = autoAssociate(repo, { ...candidate, evidence });
      if (created && row) repo.setCandidateStatus(row.id, 'confirmed');
      bound ||= created;
      changed ||= created || queued;
    } else if (!directOnly) {
      pending.push(candidate);
    }
  }
  if (!catalog || !bound) {
    for (const candidate of pending) {
      const queued = queueCandidate(repo, candidate);
      changed ||= queued.changed;
    }
  }
  return changed;
}
