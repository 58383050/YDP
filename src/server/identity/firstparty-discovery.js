import { artistUrl, firstPartyOrigin } from '../platform/firstparty.js';
import { reconcileSource } from './startup-arbitration.js';

function anchors(repo, artistId) {
  return repo.listAccounts(artistId).filter(row => ['D', 'Y', 'P'].includes(row.platform)
    && row.status === 'active' && repo.listAccountsByPlatformUid(row.platform, row.account_uid).length === 1);
}

export function reconcileFirstParty(repo, library, artistId, index) {
  const groups = new Map();
  for (const { platform: site, account_uid: uid } of anchors(repo, artistId)) {
    const page = repo.profilePages.read(site, uid) ?? [];
    const indexed = site === 'P' ? [] : index?.links({ site, uid }) ?? [];
    for (const { lookup, raw } of [...indexed, ...page]) {
      if (!lookup) continue;
      const separator = lookup.indexOf(':');
      const source = lookup.slice(0, separator);
      if (!firstPartyOrigin(source)) continue;
      const accountUid = lookup.slice(separator + 1);
      if (!artistUrl(source, accountUid)) continue;
      if (!groups.has(source)) groups.set(source, new Map());
      const candidates = groups.get(source);
      if (!candidates.has(accountUid)) candidates.set(accountUid, {
        displayName: source === 'BILIBILI' && /^\d+$/.test(accountUid) ? '' : accountUid,
        works: [], evidence: [],
      });
      const { evidence } = candidates.get(accountUid);
      if (!evidence.some(item => item.url === raw)) evidence.push({ kind: 'cross_link', url: raw });
    }
  }
  if (!groups.size) return false;
  const existing = Map.groupBy(repo.listArtistCandidates(artistId), row => row.platform);
  let changed = false;
  for (const [source, candidates] of groups) {
    const batch = { source, samples: [], results: [], sufficient: false };
    if (reconcileSource(repo, library, artistId, batch, existing.get(source) ?? [], { candidates })) {
      changed = true;
    }
  }
  return changed;
}

export async function finishProfileLinks(options, artist, profiles, verifyPixivAccount) {
  const { identityRepo, libraryRepo, publish } = options;
  const { id, lifetime } = artist;
  if (profiles) {
    for (const row of anchors(identityRepo, id)) {
      if (row.platform === 'P' && !identityRepo.profilePages.read('P', row.account_uid)) {
        await verifyPixivAccount(row.account_uid);
        if (identityRepo.getArtistLifetime(id) !== lifetime) return;
      }
    }
  }
  if (identityRepo.transaction(() => reconcileFirstParty(identityRepo, libraryRepo, id, profiles))) {
    publish({ kind: 'identity' });
  }
}
