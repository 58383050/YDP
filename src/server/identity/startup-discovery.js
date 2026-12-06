import path from 'node:path';
import { autoAssociate, LOCAL_WORK_EVIDENCE } from './binding.js';
import { parseFileWork } from '../library/naming.js';

const WORKS_PER_SOURCE = 2;

function sampleWorks(files, boundSources) {
  const sources = new Map();
  for (const file of files) {
    if (!file.present) continue;
    const work = parseFileWork(path.basename(file.rel_path));
    if (!work || boundSources.has(work.source)) continue;
    const ids = sources.get(work.source) ?? new Set();
    if (ids.size < WORKS_PER_SOURCE) ids.add(work.sourcePid);
    sources.set(work.source, ids);
  }
  return [...sources].map(([source, ids]) => ({ source, samples: [...ids].map((id) => ({ source, id })) }));
}

function reconcileSource(repo, libraryRepo, artistId, { source, samples, results }, existing) {
  const candidates = new Map();
  let verified = true;
  for (const [index, result] of results.entries()) {
    verified &&= !result.retry && result.outcome === 'ok' && result.candidates.length === 1
      && result.candidates[0].strength === 'strong';
    for (const candidate of result.candidates) {
      const { accountUid } = candidate;
      const evidence = candidates.get(accountUid)?.evidence
        ?? candidate.evidence.filter((item) => item.kind === 'catalog_tag');
      evidence.push({ kind: LOCAL_WORK_EVIDENCE.candidate, workId: samples[index].id, url: result.workUrl });
      candidates.set(accountUid, { ...candidate, artistId, evidence });
    }
  }
  if (verified && candidates.size === 1 && !repo.hasBindingRemoval(artistId, source)) {
    const [[accountUid, only]] = candidates;
    const uniquelyOwned = samples.every((work) => {
      const owners = libraryRepo.artistIdsForWork(work);
      return owners.size === 1 && owners.has(artistId);
    });
    if (uniquelyOwned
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

export async function discoverPendingIdentities({ identityRepo, libraryRepo, lookup, publish, waitForRetry }) {
  const completed = new Map();
  let pending = identityRepo.listArtists()
    .map(({ id }) => ({
      id, lifetime: identityRepo.getArtistLifetime(id),
      sources: sampleWorks(libraryRepo.listFiles(id), boundSources(identityRepo, id)),
    }))
    .filter(({ sources }) => sources.length > 0);
  const batchCount = new Set(pending.flatMap(({ sources }) => sources.flatMap(({ samples }) =>
    samples.map(({ source, id }) => `${source}:${id}`)))).size;

  for (let attempt = 0; pending.length > 0; attempt++) {
    const deferred = [];
    const requested = new Map();
    artists: for (const { id, lifetime, sources } of pending) {
      const isCurrent = () => identityRepo.getArtistLifetime(id) === lifetime;
      if (!isCurrent()) continue;
      const bound = boundSources(identityRepo, id);
      const next = [];
      const batches = [];
      for (const group of sources) {
        if (bound.has(group.source)) continue;
        const results = [];
        for (const work of group.samples) {
          const workKey = `${work.source}:${work.id}`;
          let result = completed.get(workKey) ?? requested.get(workKey);
          if (!result) {
            result = await lookup(work, batchCount, isCurrent);
            // Requests are the only yield points before the synchronous reconciliation transaction.
            if (!isCurrent()) continue artists;
            (result.retry ? requested : completed).set(workKey, result);
          }
          results.push(result);
        }
        if (results.some((result) => result.retry)) next.push(group);
        batches.push({ ...group, results });
      }
      if (next.length > 0) deferred.push({ id, lifetime, sources: next });
      if (reconcile(identityRepo, libraryRepo, id, batches)) publish({ kind: 'identity' });
    }
    if (deferred.length === 0) return;
    pending = deferred;
    await waitForRetry(attempt);
  }
}
