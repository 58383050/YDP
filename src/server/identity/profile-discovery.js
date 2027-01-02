import { selectedFirst } from '../platform/artist-priority.js';
import { reconcileFirstParty } from './firstparty-discovery.js';
import { reconcileSource } from './startup-arbitration.js';
import { recomputeStandardName } from './names.js';
import { localWorks } from './startup-samples.js';
import { artistRecords } from './artist-links.js';
import { setImmediate as yieldTurn } from 'node:timers/promises';

function matches(index, accounts, names, eligible) {
  const anchors = new Set(accounts.map(row => row.platform + ':' + row.account_uid.toLowerCase()));
  const records = new Map();
  const add = (row, evidence) => {
    const key = row.site + ':' + row.uid;
    if (records.has(key)) return;
    const links = index.links(row).filter(link => link.lookup);
    if (accounts.some(account => account.platform === 'P')
      && links.some(link => link.lookup.startsWith('P:') && !anchors.has(link.lookup))) return;
    records.set(key, { ...row, links, evidence });
  };
  for (const anchor of anchors) {
    for (const row of index.byAccount(anchor)) {
      const link = index.links(row).find(item => item.lookup === anchor);
      add(row, [{ kind: 'cross_link', url: link.raw }]);
    }
  }
  const named = new Map(names.flatMap(name => index.byName(name).map(row => [row.site + ':' + row.uid, row])));
  for (const account of accounts) {
    if (!index.sites.includes(account.platform)) continue;
    const row = { site: account.platform, uid: account.account_uid };
    add(named.get(row.site + ':' + row.uid) ?? row, []);
  }
  const unique = () => [...Map.groupBy(records.values(), row => row.site).values()].flatMap(rows => {
    const exact = rows.filter(row => named.has(row.site + ':' + row.uid));
    return rows.length === 1 ? rows : exact.length === 1 ? exact : [];
  });
  for (const row of unique()) {
    if (!anchors.has(row.site + ':' + row.uid) && !eligible(row)) continue;
    for (const link of row.links) {
      if (anchors.has(link.lookup)) continue;
      const linked = index.byAccount(link.lookup);
      const bySite = Map.groupBy(linked, item => item.site);
      if (bySite.get(row.site)?.length !== 1) continue;
      for (const [site, peers] of bySite) {
        if (site !== row.site && peers.length === 1) add(peers[0], [...row.evidence, { kind: 'cross_link', url: link.raw }]);
      }
    }
  }
  return unique();
}

function isFalsifiedFolderCandidate(index, item, owner) {
  if (!owner || item.status !== 'pending'
    || !item.evidence.some(fact => fact.kind === 'folder_name')
    || item.evidence.some(fact => !['folder_name', 'catalog_tag'].includes(fact.kind))) return false;
  const owners = index.links({ site: item.platform, uid: item.account_uid })
    .filter(link => link.lookup?.startsWith('P:'));
  return owners.length > 0 && !owners.some(link => link.lookup === 'P:' + owner.account_uid);
}

function discoverProfiles(index, repo, library, artistId, works) {
  const accounts = repo.listAccounts(artistId);
  const active = accounts.filter(row => row.status === 'active'
    && repo.listAccountsByPlatformUid(row.platform, row.account_uid).length === 1);
  if (!active.length || active.filter(row => row.platform === 'P').length > 1) return false;
  const names = repo.listNames(artistId);
  const rejected = new Set(names.filter(row => row.is_falsified).map(row => row.name));
  const valid = names.filter(row => !row.is_falsified).map(row => row.name);
  const existing = repo.listArtistCandidates(artistId);
  const owner = active.find(account => account.platform === 'P');
  let changed = false;
  if (owner) {
    for (const item of existing) {
      if (!isFalsifiedFolderCandidate(index, item, owner)) continue;
      repo.setCandidateStatus(item.id, 'denied');
      repo.addEvent('candidate_denied', `binding_candidate:${item.id}`, 'profile_pixiv_conflict');
      item.status = 'denied';
      changed = true;
    }
  }
  function eligible({ site, uid, name }) {
    if (works.has(site) || rejected.has(name) || accounts.some(account => account.platform === site)) return;
    const prior = existing.filter(item => item.platform === site);
    if (prior.some(item => item.status === 'pending' ? item.account_uid !== uid : item.account_uid === uid)
      || repo.listAccountsByPlatformUid(site, uid).length || repo.hasBindingRemoval(artistId, site)) return;
    return prior;
  }
  for (const row of matches(index, active, valid, eligible)) {
    if (row.site === 'Y' && row.name && active.some(account => account.platform === 'Y' && account.account_uid === row.uid)) {
      const sources = repo.currentSourceNames(artistId);
      if (row.name === sources.y && sources.p && repo.currentName(artistId) === sources.p) {
        const standard = recomputeStandardName(repo, artistId);
        changed ||= standard.name !== sources.p;
      }
      continue;
    }
    const prior = eligible(row);
    if (!prior) continue;
    const { site, uid, name, evidence } = row;
    const folder = { artistId, platform: site, accountUid: uid, displayName: name,
      evidence: [{ kind: 'catalog_tag', tag: name }, ...evidence] };
    if (reconcileSource(repo, library, artistId, { source: site, folder, samples: [], results: [] }, prior)) changed = true;
  }
  return changed;
}

function matcher(index, { identityRepo, libraryRepo, publish }) {
  return function match({ id, works, lifetime }, includeLinks = true) {
    if (identityRepo.getArtistLifetime(id) !== lifetime) return;
    const changed = identityRepo.transaction(() => {
      const discovered = discoverProfiles(index, identityRepo, libraryRepo, id, works);
      return (includeLinks && reconcileFirstParty(identityRepo, libraryRepo, id, index)) || discovered;
    });
    if (changed) publish({ kind: 'identity' });
  };
}

export async function refreshPendingProfiles(options) {
  const { identityRepo, profileRequest, signal, wait } = options;
  const verifications = new Map();
  function verify(id) {
    if (!verifications.has(id)) verifications.set(id, options.revisit(id));
  }
  let scan;
  let dirty = false;
  let failure;
  function onProgress(index) {
    dirty = true;
    if (scan || failure) return;
    scan = (async () => {
      try {
        while (dirty && !signal?.aborted) {
          dirty = false;
          await reconcilePending(index, options, verify);
        }
      } catch (error) {
        failure = error;
      } finally {
        scan = null;
      }
    })();
  }
  async function onSite(index) {
    onProgress(index);
    await scan;
    if (failure) throw failure;
  }
  await identityRepo.profiles(profileRequest, Infinity, null, {
    signal, currentOnly: true, wait, onSite, onProgress, yieldBackground: options.yieldBackground,
  });
  await scan;
  if (failure) throw failure;
  await Promise.all(verifications.values());
}

async function reconcilePending(index, options, verify) {
  const { identityRepo, libraryRepo, signal, yieldBackground = yieldTurn } = options;
  await yieldBackground();
  if (signal?.aborted) return;
  const match = matcher(index, options);
  for (const id of identityRepo.pendingArtistIds()) {
    await yieldBackground();
    if (signal?.aborted) return;
    const pending = identityRepo.listArtistCandidates(id).filter(row => row.status === 'pending');
    if (!pending.length) continue;
    const lifetime = identityRepo.getArtistLifetime(id);
    const files = await libraryRepo.sampleFiles(id, yieldBackground);
    const works = await localWorks(files, { pending, yieldBackground });
    if (signal?.aborted) return;
    match({ id, works, lifetime });
    const pixiv = pending.filter(row => row.platform === 'P');
    if (pixiv.length !== 1 || identityRepo.listAccounts(id).some(row => row.platform === 'P')) continue;
    const linked = index.byAccount('P:' + pixiv[0].account_uid);
    if (artistRecords(identityRepo, id, index.sites).some(record => linked.some(row =>
      row.site === record.platform && row.uid === record.id))) verify(id);
  }
}

export async function prepareProfiles(options) {
  const { identityRepo, profileRequest, artistId } = options;
  if (!profileRequest) return null;
  const index = await identityRepo.profiles(profileRequest, 2, null, { currentOnly: artistId === undefined });
  const match = matcher(index, options);
  async function complete(pending) {
    if (artistId !== undefined) return;
    await identityRepo.profiles(profileRequest, Infinity, async () => {
      for (const artist of selectedFirst(await pending, row => row.id, identityRepo.listSelection())) {
        match(artist);
        await yieldTurn();
      }
    });
  }
  function read({ platform, id, name }) {
    if (id && index.sites.includes(platform) && !['Y', 'D'].includes(platform)) {
      const urls = index.links({ site: platform, uid: id }).filter(link => link.lookup).map(link => link.raw);
      return { ok: true, recordId: id, urls, wikiUrls: [], retry: false };
    }
    if (!name) return;
    const rows = index.byName(name).filter(row => row.site === platform && row.name === name && (!id || row.uid === id));
    if (rows.length !== 1) return;
    const links = index.links(rows[0]).filter(link => link.lookup);
    if (id && !links.some(link => link.lookup.startsWith('P:'))) return;
    const urls = links.map(link => link.raw);
    return { ok: true, recordId: rows[0].uid, urls, wikiUrls: [], retry: false };
  }
  return { match: artist => match(artist, false), complete, read, sites: index.sites, links: index.links };
}
