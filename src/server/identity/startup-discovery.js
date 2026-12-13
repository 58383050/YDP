import { directArtists, localWorks, WORKS_PER_SOURCE } from './startup-samples.js';
import { reconcileSource } from './startup-arbitration.js';
import { pixivBacklinks, yandeBacklinks } from './cross-source-evidence.js';
import { artistRecords, pixivClues, folderBatches } from './artist-links.js';

function boundSources(repo, artistId) {
  return new Set(repo.listAccounts(artistId).map(({ platform }) => platform));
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

function addLinkCandidate(candidates, accountUid, displayName, evidence, work) {
  const uid = String(accountUid ?? '');
  if (!uid) return;
  const entry = candidates.get(uid) ?? { accountUid: uid, displayName: String(displayName ?? ''), evidence: [], works: [] };
  if (!entry.displayName && displayName) entry.displayName = String(displayName);
  if (!entry.evidence.some((item) => item.kind === evidence.kind && item.url === evidence.url)) {
    entry.evidence.push(evidence);
    if (work) entry.works.push(work);
  }
  candidates.set(uid, entry);
}

async function collectLinkCandidates({ records, readArtistLinks, lookup, verifyPixivAccount, isCurrent }) {
  const candidates = new Map();
  const yandeProfiles = new Map();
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
        if (record.platform === 'Y') yandeProfiles.set(record.id, { uid: checked.uid, url: clue.url });
        continue;
      }
      const target = { source: 'P', id: clue.workId };
      const result = await lookup(target);
      if (!isCurrent()) return null;
      if (result?.retry) retry = true;
      for (const candidate of result?.candidates ?? []) {
        addLinkCandidate(candidates, candidate.accountUid, candidate.displayName, {
          kind: 'cross_link', url: clue.url,
        }, { target, result });
      }
    }
  }
  return { candidates, retry, yandeProfiles };
}

// 一件 P 作品可由 Y 画师页独立补强。只认该 Y 记录自己的主页外链和同件作品的当轮作者。
async function corroborateYande(batch, links, lookup) {
  if (links.retry || links.candidates.size !== 1) return;
  const profile = links.yandeProfiles.get(batch.results[0].candidates[0]?.accountUid);
  if (!profile) return;
  const author = await lookup(batch.samples[0]);
  if (author.retry) batch.retry = true;
  else if (author.outcome === 'ok' && author.candidates[0].accountUid === profile.uid) {
    batch.profile = profile;
  }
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
      if (bound.has(batch.source) && !existing.get(batch.source)?.some(row => row.status === 'pending')) continue;
      const pixiv = batch.source === 'P';
      if (reconcileSource(
        repo, libraryRepo, artistId, batch, existing.get(batch.source) ?? [],
        pixiv ? link : null, pixiv ? retry : false, bound.has(batch.source),
      )) changed = true;
    }
    return changed;
  });
}

function collectAuthors(results, authors = new Set()) {
  for (const { candidates } of results) {
    if (candidates.length === 1) authors.add(candidates[0].accountUid);
  }
  return authors;
}

// 等画师页和跨站回链都到齐，再决定哪些平台需要突破两件初样。已读作品由同轮缓存复用。
async function completeLocalSamples(batch, local, pending, links, lookup, isCurrent) {
  let position = batch.samples.length - (batch.targets?.length ?? 0);
  const authors = collectAuthors(batch.results, new Set(links?.candidates.keys()));
  const exhaustive = () => pending || authors.size > 1;
  // 初次发现时，无法核实作者的 PID 不占有效样本名额。只补本站作品，回链仍在批次末尾。
  const verified = new Set();
  function record(work, result) {
    if (!result.retry && result.outcome === 'ok' && result.candidates.length === 1) {
      verified.add(work.contentKey ?? work.id);
    }
  }
  if (!exhaustive()) {
    if (batch.source !== 'P') return;
    for (let i = 0; i < position; i++) record(batch.samples[i], batch.results[i]);
  }
  const sampled = new Set(batch.samples);
  for (const work of local.all) {
    if (!exhaustive() && verified.size >= WORKS_PER_SOURCE) break;
    if (sampled.has(work)) continue;
    if (!isCurrent()) return;
    const result = await lookup(work);
    batch.samples.splice(position, 0, work);
    batch.results.splice(position++, 0, result);
    if (result.retry) batch.retry = true;
    if (!exhaustive()) {
      record(work, result);
      collectAuthors([result], authors);
    }
  }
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
    if (!bound.has(source)) {
      const direct = readsLinks && collectAuthors(results).size > 1 ? samples : local.samples;
      batches.push({
        source, directOnly, samples: [...direct],
        results: direct === samples ? results : direct.map(work => results[samples.indexOf(work)]),
      });
    }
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
      pixiv, directOnly, lookup, findYande, searchYandeImages,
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
  identityRepo, libraryRepo, lookup, readPixivLink, findYande, searchYandeImages, indexed, artistId,
  readLocalImage, readYandeImage, readArtistLinks, verifyPixivAccount, folderPosts, publish, waitForRetry,
}, releases) {
  const completed = new Map();
  // 先复核已有待办，避免无关画师的大批回链或站点退避在每次重启时都排在它们前面。
  // 这里只决定顺序，仲裁仍在事务内重新读取候选和人工决定。
  const queued = artistId === undefined ? identityRepo.pendingArtistIds() : new Set();
  console.log(`startup identity discovery started pending=${queued.size}`);
  // 两段共用同轮请求缓存。完整发现只在其余内容键核实后取样。
  let pending = indexed ? indexed.direct : await directArtists(identityRepo, libraryRepo, queued);
  let requested = new Map();
  for (let attempt = -1; ; attempt++) {
    if (attempt === 0) {
      if (indexed && !await indexed.ready) return;
      pending = [];
      const artists = artistId === undefined ? identityRepo.listArtists() : [{ id: artistId }];
      for (const { id } of artists) {
        const lifetime = identityRepo.getArtistLifetime(id);
        const pendingRows = queued.has(id)
          ? identityRepo.listArtistCandidates(id).filter(row => row.status === 'pending') : [];
        const works = await localWorks(libraryRepo.listFiles(id), { pending: pendingRows });
        if (!works.size && !artistRecords(identityRepo, id).length) continue;
        // [选择] Pending reviews first, then unbound mixed folders with independent cross-site clues.
        const mixed = works.size > 1 && !identityRepo.countAccounts(id);
        const priority = queued.has(id) ? 0 : mixed ? 1 : 2;
        pending.push({ id, lifetime, works, priority });
      }
      pending.sort((a, b) => a.priority - b.priority);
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
      const pendingSources = new Set(identityRepo.listArtistCandidates(id)
        .filter(row => row.status === 'pending').map(row => row.platform));
      const settled = boundSources(identityRepo, id).difference(pendingSources);
      const result = await collectBatches({
        works, bound: settled, lookup: read, directOnly,
        readPixivLink, findYande, searchYandeImages, readLocalImage, readYandeImage, isCurrent,
      });
      if (!result) continue;
      let linkRetry = false;
      let links = null;
      const single = result.batches.find(batch => batch.source === 'Y' && batch.targets?.length
        && !batch.sufficient && !batch.retry);
      if (!directOnly && (!settled.has('P') || single)) {
        // Bound/pending records and this round's Y/D works are both entry points.
        const denied = identityRepo.listArtistCandidates(id).filter(row => row.status === 'denied');
        const current = batchRecords(result.batches).filter(record => !denied.some(row =>
          row.platform === record.platform && row.account_uid === record.id));
        const records = uniqueRecords([...artistRecords(identityRepo, id), ...current]);
        if (records.length > 0) {
          links = await collectLinkCandidates({
            records, readArtistLinks, lookup: read, verifyPixivAccount, isCurrent,
          });
          if (!links) continue;
          linkRetry = links.retry;
          if (single) {
            await corroborateYande(single, links, read);
            result.retry ||= single.retry;
          }
          if (settled.has('P')) links = null;
        }
      }
      if (!directOnly) {
        for (const batch of result.batches) {
          const local = works.get(batch.source);
          if (!local) continue;
          await completeLocalSamples(batch, local, pendingSources.has(batch.source),
            batch.source === 'P' ? links : null, read, isCurrent);
          result.retry ||= batch.retry;
        }
        if (!isCurrent()) continue;
      }
      if (!directOnly && works.size) {
        const name = libraryRepo.getFolder(id)?.rel_path;
        const folders = await folderBatches({
          repo: identityRepo, artistId: id, name, local: result.batches, works,
          readLinks: readArtistLinks, folderPosts, lookup: read, isCurrent,
        });
        if (!isCurrent() || libraryRepo.getFolder(id)?.rel_path !== name) continue;
        result.retry ||= folders.retry;
        result.batches.push(...folders.batches);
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
      if (!directOnly) console.log(`startup identity full attempt=${attempt} position=${index + 1}/${pending.length} artist=${id} changed=${changed} retry=${Boolean(result.retry || linkRetry)}`);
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
