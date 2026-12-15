import { reconcileSource } from './startup-arbitration.js';
import { recomputeStandardName } from './names.js';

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
    if (!['Y', 'D'].includes(account.platform)) continue;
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
      if (linked.length !== 2 || linked[0].site === linked[1].site) continue;
      const other = linked.find(item => item.site !== row.site);
      add(other, [...row.evidence, { kind: 'cross_link', url: link.raw }]);
    }
  }
  return unique();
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
  function eligible({ site, uid, name }) {
    if (works.has(site) || rejected.has(name) || accounts.some(account => account.platform === site)) return;
    const prior = existing.filter(item => {
      if (item.platform !== site) return false;
      if (!owner || item.status !== 'pending' || item.account_uid === uid
        || !item.evidence.some(fact => fact.kind === 'folder_name')
        || item.evidence.some(fact => !['folder_name', 'catalog_tag'].includes(fact.kind))) return true;
      const owners = index.links({ site, uid: item.account_uid }).filter(link => link.lookup?.startsWith('P:'));
      return !owners.length || owners.some(link => link.lookup === 'P:' + owner.account_uid);
    });
    if (prior.some(item => item.status === 'pending' ? item.account_uid !== uid : item.account_uid === uid)
      || repo.listAccountsByPlatformUid(site, uid).length || repo.hasBindingRemoval(artistId, site)) return;
    return prior;
  }
  let changed = false;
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

export async function prepareProfiles({ identityRepo, libraryRepo, profileRequest, artistId, publish }) {
  if (!profileRequest) return null;
  const index = await identityRepo.profiles(profileRequest, 2);
  function match({ id, works, lifetime }) {
    if (identityRepo.getArtistLifetime(id) !== lifetime) return;
    if (identityRepo.transaction(() => discoverProfiles(index, identityRepo, libraryRepo, id, works))) {
      publish({ kind: 'identity' });
    }
  }
  async function complete(pending) {
    if (artistId !== undefined) return;
    await identityRepo.profiles(profileRequest, Infinity, async () => {
      for (const artist of await pending) match(artist);
    });
  }
  function read({ platform, id, name }) {
    if (!name) return;
    const rows = index.byName(name).filter(row => row.site === platform && row.name === name && (!id || row.uid === id));
    if (rows.length !== 1) return;
    const links = index.links(rows[0]).filter(link => link.lookup);
    if (id && !links.some(link => link.lookup.startsWith('P:'))) return;
    const urls = links.map(link => link.raw);
    return { ok: true, recordId: rows[0].uid, urls, wikiUrls: [], retry: false };
  }
  return { match, complete, read };
}
