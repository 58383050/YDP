import { directArtists, localWorks } from './startup-samples.js';
import { autoAssociate, LOCAL_WORK_EVIDENCE, mergeEvidence, queueCandidate } from './binding.js';
import { pixivBacklinks, yandeBacklinks } from './cross-source-evidence.js';
import { pixivClues } from './artist-links.js';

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

function reconcileSource(
  repo, libraryRepo, artistId,
  { source, samples, targets = [], results, sufficient = true, directOnly },
  existing, link = null, retry = false,
) {
  const shared = sharedCredits(source, samples, results, existing);
  if (shared) results = results.map(r => ({ ...r, candidates: r.candidates.filter(c => c.accountUid === shared) }));
  const candidates = new Map();
  let verified = sufficient;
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
      evidence.push({ kind: LOCAL_WORK_EVIDENCE.candidate, source: anchor.source, workId: anchor.id, url: result.workUrl });
      candidates.set(accountUid, { ...candidate, artistId, evidence });
    }
  }
  // Verified artist-record links join the same arbitration as work backlinks; neither
  // source may commit a Pixiv binding on its own while the other is still unresolved.
  if (link) {
    for (const [accountUid, entry] of link.candidates) {
      const prior = candidates.get(accountUid);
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
  const linked = link != null && !link.retry && link.candidates.size > 0;
  if ((verified || consensus || linked) && candidates.size === 1 && !retry && !link?.retry
    && !repo.hasBindingRemoval(artistId, source)) {
    const [[accountUid, only]] = candidates;
    const uniquelyOwned = samples.every((work) => {
      const owners = libraryRepo.artistIdsForWork(work);
      return owners.size === 1 && owners.has(artistId);
    });
    const targetsUncontested = targets.every((target) => {
      const owners = libraryRepo.artistIdsForWork(target);
      return owners.size === 0 || (owners.size === 1 && owners.has(artistId));
    });
    // Only active pending candidates can still disagree about the owner: a denied other
    // account is the user's decision on that account alone and must not block this one,
    // while a denied candidate for this same account stays authoritative.
    const active = existing.filter((row) => row.status === 'pending');
    const deniedUids = new Set(existing
      .filter((row) => row.status === 'denied')
      .map((row) => String(row.account_uid)));
    if (uniquelyOwned && targetsUncontested
      && (shared || active.every((row) => String(row.account_uid) === accountUid))
      && !deniedUids.has(accountUid)
      && repo.listAccountsByPlatformUid(source, accountUid).length === 0) {
      const pending = active.find((row) => String(row.account_uid) === accountUid) ?? null;
      // Only this round's candidate marker becomes verified: the arbitration resolved the
      // owner from this round's samples. Historical pending evidence is merged afterwards,
      // except a local work re-verified this round: it keeps only the verified entry.
      const evidence = promoteEvidence(only.evidence, pending?.evidence ?? []);
      const { created } = autoAssociate(repo, { ...only, evidence });
      if (created && pending) repo.setCandidateStatus(pending.id, 'confirmed');
      return created;
    }
  }
  // 新疑似账号须等完整发现读取原有候选的画师页后再入队，避免改变回链入口。
  if (directOnly) return false;
  let changed = false;
  const known = new Map(existing.map((row) => [String(row.account_uid), row]));
  for (const [accountUid, candidate] of candidates) {
    const row = known.get(accountUid);
    if (row && row.status !== 'pending') continue;
    const queued = queueCandidate(repo, {
      artistId, platform: source, accountUid, displayName: candidate.displayName, evidence: candidate.evidence,
    });
    changed ||= queued.changed;
  }
  return changed;
}

function boundSources(repo, artistId) {
  return new Set(repo.listAccounts(artistId).map(({ platform }) => platform));
}

// Y/D records available for link discovery: bound accounts and pending candidates
// both mean the artist record has been obtained or is being verified.
function artistRecords(repo, artistId) {
  const records = new Map();
  const add = (platform, accountUid, displayName) => {
    if (platform !== 'Y' && platform !== 'D') return;
    const key = `${platform}:${accountUid}`;
    if (!records.has(key)) {
      records.set(key, { platform, id: String(accountUid), name: String(displayName ?? '') });
    }
  };
  for (const account of repo.listAccounts(artistId)) {
    add(account.platform, account.account_uid, account.display_name);
  }
  const bound = new Set(repo.listAccounts(artistId).map((account) => account.platform));
  const pendingByPlatform = new Map();
  for (const candidate of repo.listArtistCandidates(artistId)) {
    if (candidate.status !== 'pending') continue;
    if (candidate.platform !== 'Y' && candidate.platform !== 'D') continue;
    if (bound.has(candidate.platform)) continue;
    const rows = pendingByPlatform.get(candidate.platform) ?? [];
    rows.push(candidate);
    pendingByPlatform.set(candidate.platform, rows);
  }
  for (const rows of pendingByPlatform.values()) {
    if (rows.length === 1) add(rows[0].platform, rows[0].account_uid, rows[0].display_name);
  }
  return [...records.values()];
}

// Artist records identified by this round's Y/D works but not bound yet. A batch with
// disagreeing accounts names no single record, so its links stay unread this round.
function batchRecords(batches) {
  const records = [];
  for (const batch of batches) {
    if (batch.source !== 'Y' && batch.source !== 'D') continue;
    const uids = new Set();
    let name = '';
    for (const result of batch.results) {
      for (const candidate of result?.candidates ?? []) {
        uids.add(String(candidate.accountUid));
        if (!name) name = String(candidate.displayName ?? '');
      }
    }
    if (uids.size === 1) records.push({ platform: batch.source, id: [...uids][0], name });
  }
  return records;
}

function uniqueRecords(records) {
  const seen = new Set();
  return records.filter(({ platform, id }) => {
    const key = `${platform}:${id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function addLinkCandidate(candidates, accountUid, displayName, evidence) {
  const uid = String(accountUid ?? '');
  if (!uid) return;
  const entry = candidates.get(uid) ?? { accountUid: uid, displayName: String(displayName ?? ''), evidence: [] };
  if (!entry.displayName && displayName) entry.displayName = String(displayName);
  if (!entry.evidence.some((item) => item.kind === evidence.kind && item.url === evidence.url)) {
    entry.evidence.push(evidence);
  }
  candidates.set(uid, entry);
}

async function collectLinkCandidates({ records, readArtistLinks, lookup, verifyPixivAccount, isCurrent }) {
  const candidates = new Map();
  let retry = false;
  for (const record of records) {
    const links = await readArtistLinks(record);
    if (!isCurrent()) return null;
    if (links?.retry) retry = true;
    if (!links?.ok) continue;
    for (const clue of pixivClues([...(links.urls ?? []), ...(links.wikiUrls ?? [])])) {
      if (!isCurrent()) return null;
      if (clue.kind === 'account') {
        const checked = await verifyPixivAccount(clue.uid, isCurrent);
        if (!isCurrent()) return null;
        if (checked?.retry) retry = true;
        if (!checked?.ok) continue;
        addLinkCandidate(candidates, checked.uid, checked.name, { kind: 'homepage_link', url: clue.url });
        continue;
      }
      const result = await lookup({ source: 'P', id: clue.workId });
      if (!isCurrent()) return null;
      if (result?.retry) retry = true;
      for (const candidate of result?.candidates ?? []) {
        addLinkCandidate(candidates, candidate.accountUid, candidate.displayName, {
          kind: 'cross_link', url: clue.url,
        });
      }
    }
  }
  return { candidates, retry };
}

function reconcile(repo, libraryRepo, artistId, completedSources, { link = null, retry = false } = {}) {
  return repo.transaction(() => {
    const bound = boundSources(repo, artistId);
    const existing = Map.groupBy(repo.listArtistCandidates(artistId), ({ platform }) => platform);
    let changed = false;
    const batches = [...completedSources];
    // Link-only discovery uses the same Pixiv arbitration as local P works: one P batch
    // consumes the verified links, so candidate status rules exist in one place only.
    if (link && !link.retry && !batches.some((batch) => batch.source === 'P')) {
      batches.push({ source: 'P', samples: [], targets: [], results: [], sufficient: false });
    }
    for (const batch of batches) {
      if (bound.has(batch.source)) continue;
      const pixiv = batch.source === 'P';
      if (reconcileSource(
        repo, libraryRepo, artistId, batch, existing.get(batch.source) ?? [],
        pixiv ? link : null, pixiv ? retry : false,
      )) changed = true;
    }
    return changed;
  });
}

async function collectBatches({
  works, bound, lookup, directOnly, readPixivLink, findYande, searchYandeImages,
  readLocalImage, readYandeImage, isCurrent,
}) {
  const batches = [];
  const booru = [];
  const pixiv = works.get('P');
  let retry = false;
  // Only retries that can still hide a conflicting Pixiv owner block a P auto-bind.
  // A best-effort Y supplement for a P-only artist defers the round but never blocks
  // local Pixiv evidence.
  let blockingRetry = false;
  for (const [source, local] of works) {
    if (!isCurrent()) return null;
    // P-only 待办在优先阶段仅核 Y 回链，P 账号仍等完整仲裁。
    if (directOnly && source === 'P') continue;
    const readsLinks = !directOnly && (source === 'Y' || source === 'D') && !bound.has('P');
    if (bound.has(source) && !readsLinks) continue;
    const samples = readsLinks ? local.all : local.samples;
    const results = [];
    for (const work of samples) {
      if (!isCurrent()) return null;
      results.push(await lookup(work));
    }
    const sourceRetry = results.some((result) => result.retry);
    retry ||= sourceRetry;
    if (source !== 'P') blockingRetry ||= sourceRetry;
    if (readsLinks) booru.push({ samples, results });
    if (!bound.has(source)) batches.push({
      source, directOnly, samples: local.samples,
      results: local.samples.map((work) => results[samples.indexOf(work)]),
    });
  }
  if (!isCurrent()) return null;

  const linked = booru.length > 0
    ? await pixivBacklinks({ groups: booru, lookup, readPixivLink, isCurrent })
    : null;
  if (booru.length > 0 && !linked) return null;
  const direct = batches.find(({ source }) => source === 'P');
  if (linked) {
    retry ||= linked.retry;
    blockingRetry ||= linked.retry;
    if (linked.samples.length > 0) {
      if (direct) {
        direct.samples.push(...linked.samples);
        direct.results.push(...linked.results);
        direct.targets = linked.targets;
        // Direct P evidence keeps its existing threshold. Verified link contradictions still enter the same arbitration.
        direct.sufficient = !linked.retry;
      } else {
        batches.push(linked);
      }
    } else if (direct && linked.retry) {
      // A pending Y/D read can still hide a conflicting Pixiv owner: P must not confirm this round.
      direct.sufficient = false;
    }
  }
  if (works.size === 1 && pixiv && !bound.has('Y') && isCurrent()) {
    const supplemented = await yandeBacklinks({
      samples: pixiv.backlinkSamples ?? pixiv.samples, lookup, findYande, searchYandeImages,
      readPixivLink, readLocalImage, readYandeImage, isCurrent,
    });
    retry ||= supplemented.retry;
    batches.push({ ...supplemented, directOnly });
  }
  return isCurrent() ? { batches, retry, blockingRetry } : null;
}

export async function discoverPendingIdentities(options) {
  const releases = new Map();
  try {
    await discover(options, releases);
  } finally {
    for (const release of releases.values()) release();
  }
}

async function discover({
  identityRepo, libraryRepo, lookup, readPixivLink, findYande, searchYandeImages, indexed,
  readLocalImage, readYandeImage, readArtistLinks, verifyPixivAccount, publish, waitForRetry,
}, releases) {
  const completed = new Map();
  // 先复核已有待办，避免无关画师的大批回链或站点退避在每次重启时都排在它们前面。
  // 这里只决定顺序，仲裁仍在事务内重新读取候选和人工决定。
  const queued = identityRepo.pendingArtistIds();
  console.log(`startup identity discovery started pending=${queued.size}`);
  // 两段共用同轮请求缓存。完整发现只在其余内容键核实后取样。
  let pending = indexed ? indexed.direct : await directArtists(identityRepo, libraryRepo, queued);
  let requested = new Map();
  for (let attempt = -1; ; attempt++) {
    if (attempt === 0) {
      if (indexed && !await indexed.ready) return;
      pending = [];
      const artists = identityRepo.listArtists().sort((a, b) => Number(queued.has(b.id)) - Number(queued.has(a.id)));
      for (const { id } of artists) {
        const lifetime = identityRepo.getArtistLifetime(id);
        const pendingRows = queued.has(id)
          ? identityRepo.listArtistCandidates(id).filter(row => row.status === 'pending') : [];
        const works = await localWorks(libraryRepo.listFiles(id), { pending: pendingRows });
        if (works.size || artistRecords(identityRepo, id).length) pending.push({ id, lifetime, works });
      }
    }
    const batchCount = new Set(pending.flatMap(({ works }) => [...works].flatMap(([source, { samples }]) =>
      samples.map(({ id }) => `${source}:${id}`)))).size;
    const deferred = [];
    for (const [index, artist] of pending.entries()) {
      const { id, lifetime, works, directOnly } = artist;
      const isCurrent = () => identityRepo.getArtistLifetime(id) === lifetime;
      if (!isCurrent()) continue;
      const authors = new Map();
      async function read(work) {
        const workKey = `${work.source}:${work.id}`;
        const cached = completed.get(workKey) ?? requested.get(workKey);
        if (cached) return cached;
        const result = await lookup(work, batchCount, isCurrent, authors);
        if (isCurrent()) (result.retry ? requested : completed).set(workKey, result);
        return result;
      }
      const result = await collectBatches({
        works, bound: boundSources(identityRepo, id), lookup: read, directOnly,
        readPixivLink, findYande, searchYandeImages, readLocalImage, readYandeImage, isCurrent,
      });
      if (!result) continue;
      let linkRetry = false;
      let links = null;
      if (!directOnly && !boundSources(identityRepo, id).has('P')) {
        // Bound/pending records and this round's Y/D works are both entry points.
        const records = uniqueRecords([...artistRecords(identityRepo, id), ...batchRecords(result.batches)]);
        if (records.length > 0) {
          links = await collectLinkCandidates({
            records, readArtistLinks, lookup: read, verifyPixivAccount, isCurrent,
          });
          if (!links) continue;
          linkRetry = links.retry;
        }
      }
      // 先发布待办结果，同一画师的首次抓取仍等完整仲裁后只登记一次。
      const release = directOnly && identityRepo.holdStartupEnrollment(id);
      if (release) releases.set(id, release);
      const changed = reconcile(identityRepo, libraryRepo, id, result.batches, {
        link: links, retry: result.blockingRetry,
      });
      if (!directOnly || !changed) {
        releases.get(id)?.();
        releases.delete(id);
      }
      if (changed) publish({ kind: 'identity' });
      if (directOnly) console.log(`startup identity position=${index + 1}/${pending.length} changed=${changed} retry=${Boolean(result.retry)}`);
      if (!directOnly && (result.retry || linkRetry)) deferred.push(artist);
    }
    if (attempt === -1) continue;
    if (deferred.length === 0) return;
    requested = new Map();
    pending = deferred;
    await waitForRetry(attempt);
  }
}
