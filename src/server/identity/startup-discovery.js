import { createDiscoveryRequests } from './discovery-requests.js';
import { finishProfileLinks } from './firstparty-discovery.js';
import { prepareProfiles } from './profile-discovery.js';
import { createSiteQueue } from '../platform/site-queue.js';
import { selectedFirst } from '../platform/artist-priority.js';
import { directArtists, localWorks, WORKS_PER_SOURCE } from './startup-samples.js';
import { reconcileSource } from './startup-arbitration.js';
import { pixivBacklinks, yandeBacklinks, danbooruBacklinks } from './cross-source-evidence.js';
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
  const pages = await Promise.all(records.map(readArtistLinks));
  for (const [index, record] of records.entries()) {
    const links = pages[index];
    if (!isCurrent()) return null;
    if (links?.retry) retry = true;
    if (!links?.ok) continue;
    for (const clue of pixivClues([...(links.urls ?? []), ...(links.wikiUrls ?? [])])) {
      if (!isCurrent()) return null;
      if (clue.kind === 'account') {
        const checked = await verifyPixivAccount(clue.uid);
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

function reconcile(repo, libraryRepo, artistId, completedSources, { link = null, retry = false, revisitPixiv } = {}) {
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
      const pixiv = batch.source === 'P';
      if (bound.has(batch.source) && !(pixiv && revisitPixiv)
        && !existing.get(batch.source)?.some(row => row.status === 'pending')) continue;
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
  works, bound, lookup, directOnly, pixivOnly, readPixivLink, findYande, searchYandeImages,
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
  const reads = await Promise.all([...works].map(async ([source, local]) => {
    if (!isCurrent()) return null;
    // P-only 待办在优先阶段仅核 Y 回链，P 账号仍等完整仲裁。
    if (directOnly && !pixivOnly && source === 'P') return null;
    const readsLinks = !directOnly && (source === 'Y' || source === 'D') && !bound.has('P');
    if (bound.has(source) && !readsLinks) return null;
    const samples = readsLinks ? local.all : local.samples;
    const results = await Promise.all(samples.map(lookup));
    return { source, local, readsLinks, samples, results };
  }));
  for (const { source, local, readsLinks, samples, results } of reads.filter(Boolean)) {
    const sourceRetry = results.some((result) => result.retry);
    retry ||= sourceRetry;
    if (source !== 'P') blockingRetry ||= sourceRetry;
    if (readsLinks) booru.push({ samples, results });
    if (!bound.has(source)) {
      const direct = readsLinks && collectAuthors(results).size > 1 ? samples : local.samples;
      batches.push({
        source, directOnly, sufficient: !pixivOnly, samples: [...direct],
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
  if (!pixivOnly && works.size === 1 && pixiv && !bound.has('Y') && isCurrent()) {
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

async function discover(options, releases) {
  const { identityRepo, libraryRepo, searchYandeImages, indexed, artistId, readLocalImage, publish } = options;
  const directQueue = createSiteQueue(1, identityRepo.listSelection);
  const prioritize = rows => selectedFirst(rows, row => row.id, identityRepo.listSelection());
  const profiles = await prepareProfiles(options);
  const requests = createDiscoveryRequests({ ...options,
    readArtistLinks: record => profiles?.read(record) ?? options.readArtistLinks(record),
  });
  const queued = artistId === undefined ? identityRepo.pendingArtistIds() : new Set();
  console.log(`startup identity discovery started pending=${queued.size}`);
  const direct = indexed ? indexed.direct : await directArtists(identityRepo, libraryRepo, queued);


  async function prepareFull() {
    if (indexed && !await indexed.ready) return [];
    const pending = [];
    const artists = artistId === undefined ? prioritize(identityRepo.listArtists()) : [{ id: artistId }];
    for (const { id } of artists) {
      const lifetime = identityRepo.getArtistLifetime(id);
      const pendingRows = queued.has(id)
        ? identityRepo.listArtistCandidates(id).filter(row => row.status === 'pending') : [];
      const files = libraryRepo.listFiles(id);
      const works = await localWorks(files, { pending: pendingRows });
      const emptyName = !files.some(file => file.present) && !identityRepo.countAccounts(id)
        && libraryRepo.getFolder(id)?.rel_path;
      if (!works.size && !emptyName && !artistRecords(identityRepo, id, profiles?.sites).length
        && !(profiles && identityRepo.countAccounts(id))) continue;
      // [选择] 待办之后先完成零绑定目录的跨站核验，尽早释放首次抓取登记。
      const priority = queued.has(id) ? 0 : identityRepo.countAccounts(id) ? 2 : 1;
      pending.push({ id, lifetime, works, priority, emptyName });
    }
    pending.sort((a, b) => a.priority - b.priority);
    // [选择] 纯 P 零绑定初样与 Y/D 待办分开跑，按完整队列规模限速。
    if (artistId === undefined) {
      const initial = pending.filter(({ works, priority }) => priority === 1 && works.size === 1
        && works.get('P')?.samples.length >= WORKS_PER_SOURCE);
      for (const artist of initial) artist.pixivFirst = true;
    }
    return prioritize(pending);
  }

  const early = Map.groupBy(prioritize(direct), artist => artist.works.keys().next().value);
  const fronts = new Map();
  for (const artists of early.values()) {
    const round = runRound(artists, -1, direct);
    for (const artist of artists) fronts.set(artist.id, round);
  }
  const pending = prepareFull();
  const full = pending.then(artists => runRound(artists, 0, artists));
  const refresh = profiles?.complete(pending);
  const rounds = await Promise.allSettled([...new Set(fronts.values()), full, refresh]);
  for (const round of rounds) if (round.status === 'rejected') throw round.reason;

  async function runRound(pending, phase, population) {
    const batchCount = new Set(population.flatMap(({ works }) => [...works].flatMap(([source, { samples }]) =>
      samples.map(({ id }) => `${source}:${id}`)))).size;
    async function visit(artist, index, attempt) {
      const { id, lifetime, directOnly, pixivOnly } = artist;
      const isCurrent = () => identityRepo.getArtistLifetime(id) === lifetime;
      if (!isCurrent()) return;
      const { read, readArtistLinks, folderPosts, verifyPixivAccount, readPixivLink,
        findYande, findDanbooru, readYandeImage, waitForRetry } = requests(batchCount, isCurrent, id);
      if (!directOnly && options.splitLocal && await options.splitLocal(id, read, isCurrent)) {
        artist.works = await localWorks(libraryRepo.listFiles(id), { pending: identityRepo.listArtistCandidates(id) });
        if (!isCurrent()) return;
      }
      const { works } = artist;
      profiles?.match(artist);
      const pendingSources = new Set(identityRepo.listArtistCandidates(id)
        .filter(row => row.status === 'pending').map(row => row.platform));
      const settled = boundSources(identityRepo, id).difference(pendingSources);
      // 提前确认的 P 仍须核对跨站线索，其他独立账号继续进入同一仲裁。
      const revisitPixiv = !directOnly && releases.has(id) && works.size === 1 && works.has('P');
      if (revisitPixiv) settled.delete('P');
      const [result, linked] = await Promise.all([
        collectBatches({
          works, bound: settled, lookup: read, directOnly, pixivOnly,
          readPixivLink, findYande, searchYandeImages, readLocalImage, readYandeImage, isCurrent,
        }),
        !directOnly && options.findDanbooru && !settled.has('D')
          ? danbooruBacklinks({ works, lookup: read, findDanbooru, readPixivLink, isCurrent }) : null,
      ]);
      if (!result || !isCurrent()) return;
      if (linked) {
        result.retry ||= linked.retry;
        if (linked.samples.length) {
          const direct = result.batches.find(batch => batch.source === 'D');
          if (direct) {
            direct.samples.push(...linked.samples);
            direct.results.push(...linked.results);
            direct.targets = linked.targets;
            direct.sufficient = linked.sufficient;
          } else result.batches.push(linked);
        }
      }
      let linkRetry = false;
      let links = null;
      const single = result.batches.find(batch => batch.source === 'Y' && batch.targets?.length
        && !batch.sufficient && !batch.retry);
      if (!directOnly && !artist.emptyName && (!settled.has('P') || single)) {
        // Bound/pending records and this round's Y/D works are both entry points.
        const denied = identityRepo.listArtistCandidates(id).filter(row => row.status === 'denied');
        const current = batchRecords(result.batches).filter(record => !denied.some(row =>
          row.platform === record.platform && row.account_uid === record.id));
        const records = uniqueRecords([...artistRecords(identityRepo, id, profiles?.sites), ...current]);
        if (records.length > 0) {
          links = await collectLinkCandidates({
            records, readArtistLinks, lookup: read, verifyPixivAccount, isCurrent,
          });
          if (!links) return;
          linkRetry = links.retry;
          if (single) {
            await corroborateYande(single, links, read);
            result.retry ||= single.retry;
          }
          if (settled.has('P')) links = null;
        }
      }
      if (!directOnly) {
        await Promise.all(result.batches.map(async batch => {
          const local = works.get(batch.source);
          if (!local) return;
          await completeLocalSamples(batch, local, pendingSources.has(batch.source),
            batch.source === 'P' ? links : null, read, isCurrent);
          result.retry ||= batch.retry;
        }));
        if (!isCurrent()) return;
      }
      if (!directOnly && (works.size || artist.emptyName)) {
        const name = artist.emptyName || libraryRepo.getFolder(id)?.rel_path;
        const folders = await folderBatches({
          repo: identityRepo, artistId: id, name, local: result.batches, works,
          readLinks: readArtistLinks, folderPosts, lookup: read, isCurrent, verifyPixivAccount,
        });
        if (!isCurrent() || libraryRepo.getFolder(id)?.rel_path !== name) return;
        if (artist.emptyName && (identityRepo.countAccounts(id) || libraryRepo.listFiles(id).some(f => f.present))) return;
        result.retry ||= folders.retry;
        result.batches.push(...folders.batches);
      }
      // 先发布待办结果，同一画师的首次抓取仍等完整仲裁后只登记一次。
      const release = directOnly && identityRepo.holdStartupEnrollment(id);
      if (release) releases.set(id, release);
      const changed = reconcile(identityRepo, libraryRepo, id, result.batches, {
        link: links, retry: result.blockingRetry, revisitPixiv,
      });
      if (!directOnly || !changed) {
        releases.get(id)?.();
        releases.delete(id);
      }
      if (changed) publish({ kind: 'identity' });
      if (!directOnly) await finishProfileLinks(options, artist, profiles, verifyPixivAccount);
      if (!directOnly) console.log(`startup identity full attempt=${attempt} position=${index + 1}/${pending.length} artist=${id} changed=${changed} retry=${Boolean(result.retry || linkRetry)}`);
      if (directOnly) console.log(`startup identity position=${index + 1}/${pending.length} artist=${id} phase=${pixivOnly ? 'P' : 'review'} changed=${changed} retry=${Boolean(result.retry)}`);
      if (!directOnly && (result.retry || linkRetry)) {
        await waitForRetry(attempt);
        return true;
      }
    }
    const results = await Promise.allSettled(pending.map(async (artist, index) => {
      const site = artist.works.keys().next().value;
      if (artist.directOnly) return directQueue(site, () => visit(artist, index, phase), artist.id);
      if (artist.pixivFirst) {
        await visit({ ...artist, directOnly: true, pixivOnly: true }, index, -1);
      }
      if (fronts.has(artist.id)) await fronts.get(artist.id);
      for (let attempt = 0; await visit(artist, index, attempt); attempt++) {
        // The failed site's timer has elapsed. Re-read binding and lifetime before retry.
      }
    }));
    const failed = results.find(r => r.status === 'rejected');
    if (failed) throw failed.reason;
  }
}
