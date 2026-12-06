import path from 'node:path';
import { autoAssociate, LOCAL_WORK_EVIDENCE } from './binding.js';
import { parseFileWork } from '../library/naming.js';
import { pixivBacklinks, yandeBacklinks } from './cross-source-evidence.js';

const WORKS_PER_SOURCE = 2;

function localWorks(files) {
  const sources = new Map();
  for (const file of files) {
    if (!file.present) continue;
    const work = parseFileWork(path.basename(file.rel_path));
    if (!work) continue;
    const ids = sources.get(work.source) ?? new Map();
    if (!ids.has(work.sourcePid)) {
      ids.set(work.sourcePid, { source: work.source, id: work.sourcePid, relPath: file.rel_path, contentKey: file.contentKey });
    }
    sources.set(work.source, ids);
  }
  return sources;
}

function reconcileSource(repo, libraryRepo, artistId, { source, samples, targets = [], results, sufficient = true }, existing) {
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
  const resolved = results.filter((result) => !result.retry && result.candidates.length === 1);
  const consensus = sufficient && resolved.length >= 2
    && results.every((result) => !result.retry && result.outcome === 'ok' && result.candidates.length <= 1)
    && candidates.size === 1;
  if ((verified || consensus) && candidates.size === 1 && !repo.hasBindingRemoval(artistId, source)) {
    const [[accountUid, only]] = candidates;
    const uniquelyOwned = samples.every((work) => {
      const owners = libraryRepo.artistIdsForWork(work);
      return owners.size === 1 && owners.has(artistId);
    });
    const targetsUncontested = targets.every((target) => {
      const owners = libraryRepo.artistIdsForWork(target);
      return owners.size === 0 || (owners.size === 1 && owners.has(artistId));
    });
    if (uniquelyOwned && targetsUncontested
      && existing.every((row) => row.status === 'pending' && row.account_uid === accountUid)
      && repo.listAccountsByPlatformUid(source, accountUid).length === 0) {
      const evidence = only.evidence.map((item) => item.kind === LOCAL_WORK_EVIDENCE.candidate
        ? { ...item, kind: LOCAL_WORK_EVIDENCE.verified } : item);
      const { created } = autoAssociate(repo, { ...only, evidence });
      const pending = existing[0];
      if (created && pending) repo.setCandidateStatus(pending.id, 'confirmed');
      return created;
    }
  }
  let changed = false;
  const known = new Set(existing.map(({ account_uid }) => account_uid));
  for (const [accountUid, candidate] of candidates) {
    if (known.has(accountUid)) continue;
    autoAssociate(repo, candidate);
    changed = true;
  }
  return changed;
}

function boundSources(repo, artistId) {
  return new Set(repo.listAccounts(artistId).map(({ platform }) => platform));
}

function reconcile(repo, libraryRepo, artistId, completedSources) {
  return repo.transaction(() => {
    const bound = boundSources(repo, artistId);
    const existing = Map.groupBy(repo.listArtistCandidates(artistId), ({ platform }) => platform);
    let changed = false;
    for (const batch of completedSources) {
      if (bound.has(batch.source)) continue;
      if (reconcileSource(repo, libraryRepo, artistId, batch, existing.get(batch.source) ?? [])) changed = true;
    }
    return changed;
  });
}

async function collectBatches({
  works, bound, lookup, readPixivLink, findYande, searchYandeImages,
  readLocalImage, readYandeImage, isCurrent,
}) {
  const batches = [];
  const booru = [];
  const pixiv = works.get('P');
  let retry = false;
  for (const [source, local] of works) {
    if (!isCurrent()) return null;
    const readsLinks = (source === 'Y' || source === 'D') && !bound.has('P');
    if (bound.has(source) && !readsLinks) continue;
    const samples = [...local.values()].slice(0, readsLinks ? local.size : WORKS_PER_SOURCE);
    const results = [];
    for (const work of samples) {
      if (!isCurrent()) return null;
      results.push(await lookup(work));
    }
    retry ||= results.some((result) => result.retry);
    if (readsLinks) booru.push({ samples, results });
    if (!bound.has(source)) batches.push({ source, samples: samples.slice(0, WORKS_PER_SOURCE), results: results.slice(0, WORKS_PER_SOURCE) });
  }
  if (!isCurrent()) return null;

  const linked = booru.length > 0
    ? await pixivBacklinks({ groups: booru, lookup, readPixivLink, isCurrent })
    : null;
  if (booru.length > 0 && !linked) return null;
  const direct = batches.find(({ source }) => source === 'P');
  if (linked) {
    retry ||= linked.retry;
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
      samples: [...pixiv.values()].slice(0, WORKS_PER_SOURCE), lookup, findYande, searchYandeImages,
      readPixivLink, readLocalImage, readYandeImage, isCurrent,
    });
    retry ||= supplemented.retry;
    batches.push(supplemented);
  }
  return isCurrent() ? { batches, retry } : null;
}

export async function discoverPendingIdentities({
  identityRepo, libraryRepo, lookup, readPixivLink, findYande, searchYandeImages,
  readLocalImage, readYandeImage, publish, waitForRetry,
}) {
  const completed = new Map();
  let pending = identityRepo.listArtists()
    .map(({ id }) => ({
      id, lifetime: identityRepo.getArtistLifetime(id),
      works: localWorks(libraryRepo.listFiles(id)),
    }))
    .filter(({ works }) => works.size > 0);
  const batchCount = new Set(pending.flatMap(({ works }) => [...works].flatMap(([source, samples]) =>
    [...samples.keys()].slice(0, WORKS_PER_SOURCE).map((id) => `${source}:${id}`)))).size;

  for (let attempt = 0; pending.length > 0; attempt++) {
    const deferred = [];
    const requested = new Map();
    for (const artist of pending) {
      const { id, lifetime, works } = artist;
      const isCurrent = () => identityRepo.getArtistLifetime(id) === lifetime;
      if (!isCurrent()) continue;
      async function read(work) {
        const workKey = `${work.source}:${work.id}`;
        const cached = completed.get(workKey) ?? requested.get(workKey);
        if (cached) return cached;
        const result = await lookup(work, batchCount, isCurrent);
        if (isCurrent()) (result.retry ? requested : completed).set(workKey, result);
        return result;
      }
      const result = await collectBatches({
        works, bound: boundSources(identityRepo, id), lookup: read,
        readPixivLink, findYande, searchYandeImages, readLocalImage, readYandeImage, isCurrent,
      });
      if (!result) continue;
      if (result.retry) deferred.push(artist);
      if (reconcile(identityRepo, libraryRepo, id, result.batches)) publish({ kind: 'identity' });
    }
    if (deferred.length === 0) return;
    pending = deferred;
    await waitForRetry(attempt);
  }
}
