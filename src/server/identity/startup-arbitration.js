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

// 合绘只解释同一作品上的共同署名。独立冲突、缺失证据、人工否认均不能被消去。
function sharedCredits(source, samples, results, existing) {
  if (source === 'P' || !results.some(r => r.candidates.length > 1)) return null;
  const solo = results.filter(r => r.candidates.length === 1);
  const uid = solo[0]?.candidates[0].accountUid;
  if (!uid || !results.every(r => !r.retry && r.outcome === 'ok'
    && r.candidates.some(c => c.accountUid === uid))) return null;
  const keys = new Set(samples.filter((w, i) => w.source === source && solo.includes(results[i])
    && results[i].candidates[0].strength === 'strong').map(w => w.contentKey).filter(Boolean));
  if (keys.size < 2) return null;
  const explained = existing.every(row => {
    if (row.status !== 'pending' || row.account_uid === uid) return true;
    const facts = row.evidence.filter(e => e.kind !== 'catalog_tag');
    return facts.length && facts.every(e => e.kind === LOCAL_WORK_EVIDENCE.candidate && e.source === source
      && samples.some((w, i) => w.id === e.workId && results[i].workUrl === e.url
        && results[i].candidates.some(c => c.accountUid === row.account_uid)));
  });
  return explained ? uid : null;
}

export function reconcileSource(
  repo, libraryRepo, artistId,
  { source, samples, targets = [], results, sufficient = true, directOnly, profile, folder, formerId },
  existing, link, retry, alreadyBound,
) {
  const shared = sharedCredits(source, samples, results, existing);
  if (shared) results = results.map(r => ({ ...r, candidates: r.candidates.filter(c => c.accountUid === shared) }));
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
  const resolved = results.filter((result) => !result.retry && result.candidates.length === 1);
  const consensus = sufficient && resolved.length >= 2 && candidates.size === 1
    && results.every((result) => !result.retry && result.candidates.length <= 1
      && (result.outcome === 'ok' || result.missingTagsOnly))
    && (results.every((result) => result.outcome === 'ok')
      || corroboratesName(repo.currentName(artistId), samples, results));
  const linked = link != null && link.candidates.size > 0;
  const known = new Map(existing.map(row => [String(row.account_uid), row]));
  const multiple = !firstPartyOrigin(source) && !shared && (candidates.size > 1 || existing.some(row =>
    row.status === 'pending' && !candidates.has(String(row.account_uid))) || alreadyBound);
  const removed = repo.hasBindingRemoval(artistId, source);
  let changed = false;
  for (const [accountUid, candidate] of candidates) {
    const row = known.get(accountUid);
    if (row && row.status !== 'pending') continue;
    const accounts = repo.listAccountsByPlatformUid(source, accountUid);
    if ((formerId && accounts.length) || accounts.some(account => account.artist_id === artistId)) continue;
    const pairs = groups.get(accountUid) ?? [];
    // 每个 UID 独立核算本轮作品。无关请求缺失不撤销已核实的署名；
    // 单作、主页等依赖整批无冲突的证据仍须等回链和画师页查完。
    const independent = independentWorkCount(pairs) >= 2
      && pairs.every(({ result }) => !result.retry && result.outcome === 'ok' && result.candidates.length === 1);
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
      const { created } = autoAssociate(repo, { ...candidate, evidence });
      if (created && row) repo.setCandidateStatus(row.id, 'confirmed');
      changed ||= created;
    } else if (!directOnly) {
      const queued = queueCandidate(repo, candidate);
      changed ||= queued.changed;
    }
  }
  return changed;
}
