// 搜索预览阶段连通本地画师大合集（artist_profile / profilePages），零出网拼出完整跨站账号列表。
import { galleryBooruOrigin, galleryBooruUrl } from '../../shared/gallery-booru.js';
import { artistSites, bindingSources } from '../platform/artist-sites.js';
import { artistUrl, firstPartyOrigin } from '../platform/firstparty.js';
import { homepageUrl } from '../platform/profile.js';
import { resolveStandardName } from './names.js';

function defaultHomepage(platform, accountUid, displayName, clientFor) {
  if (!platform || !accountUid) return null;
  if (firstPartyOrigin(platform)) return artistUrl(platform, accountUid);
  const client = typeof clientFor === 'function' ? clientFor(platform) : null;
  const origin = client?.origin;
  if (platform === 'P') return homepageUrl('P', String(accountUid), origin || 'https://www.pixiv.net');
  if (galleryBooruOrigin(platform)) {
    return displayName ? galleryBooruUrl(platform, displayName) : null;
  }
  if (platform === 'D') {
    if (!displayName) return null;
    return `${origin || 'https://danbooru.donmai.us'}/posts?tags=${encodeURIComponent(displayName)}`;
  }
  if (platform === 'Y') {
    if (!displayName) return null;
    return `${origin || 'https://yande.re'}/post?tags=${encodeURIComponent(displayName)}`;
  }
  return origin ? homepageUrl(platform, String(accountUid), origin) : null;
}

function toViewAccount({ platform, accountUid, displayName = '', homepageUrl: home = null }) {
  return {
    id: `${platform}:${accountUid}`,
    platform,
    accountUid: String(accountUid),
    displayName: String(displayName ?? ''),
    homepageUrl: home || null,
    rank: 0,
    health: { state: 'normal', faults: [] },
  };
}

function applySiteMeta(accounts) {
  const sites = bindingSources(accounts.map((acc) => acc.platform));
  const byPlatform = new Map(sites.map((site) => [site.platform, site]));
  return accounts
    .map((acc) => ({ ...acc, ...byPlatform.get(acc.platform) }))
    .sort((a, b) => a.rank - b.rank);
}

export function enrichCandidateAccounts(repo, candidate, clientFor) {
  if (!candidate?.platform || !candidate?.accountUid) return undefined;
  const byKey = new Map();
  const add = (platform, accountUid, displayName, home) => {
    const uid = String(accountUid ?? '');
    if (!platform || !uid) return;
    const key = `${platform}:${uid.toLowerCase()}`;
    const existing = byKey.get(key);
    const resolvedHome = home || defaultHomepage(platform, uid, displayName, clientFor);
    if (existing) {
      if (!existing.homepageUrl && resolvedHome) existing.homepageUrl = resolvedHome;
      if (!existing.displayName && displayName) existing.displayName = String(displayName);
      return;
    }
    byKey.set(key, toViewAccount({ platform, accountUid: uid, displayName, homepageUrl: resolvedHome }));
  };

  add(candidate.platform, candidate.accountUid, candidate.displayName, candidate.homepageUrl);

  const index = repo?.profiles?.readLocal?.();
  if (!index) return applySiteMeta([...byKey.values()]);

  const anchor = `${candidate.platform}:${String(candidate.accountUid).toLowerCase()}`;
  const matchedProfiles = new Map();
  for (const row of index.byAccount(anchor)) {
    matchedProfiles.set(`${row.site}:${row.uid}`, row);
  }
  if (index.sites.includes(candidate.platform)) {
    matchedProfiles.set(`${candidate.platform}:${candidate.accountUid}`, {
      site: candidate.platform,
      uid: String(candidate.accountUid),
      name: candidate.displayName || '',
    });
  }

  const collectLinks = (links) => {
    for (const { lookup, raw } of links) {
      if (!lookup) continue;
      const sep = lookup.indexOf(':');
      if (sep <= 0) continue;
      const platform = lookup.slice(0, sep);
      const uid = lookup.slice(sep + 1);
      if (!uid) continue;
      const home = defaultHomepage(platform, uid, '', clientFor) || (typeof raw === 'string' && /^https?:\/\//.test(raw) ? raw : null);
      add(platform, uid, firstPartyOrigin(platform) && !/^\d+$/.test(uid) ? uid : '', home);
    }
  };

  for (const row of matchedProfiles.values()) {
    add(row.site, row.uid, row.name, null);
    collectLinks(index.links(row));
    const pageLinks = repo.profilePages?.read?.(row.site, row.uid);
    if (pageLinks?.length) collectLinks(pageLinks);
  }
  const directPage = repo.profilePages?.read?.(candidate.platform, String(candidate.accountUid));
  if (directPage?.length) collectLinks(directPage);

  return applySiteMeta([...byKey.values()]);
}

export function resolveCandidateDisplayName(repo, candidate, accounts) {
  const list = Array.isArray(accounts) ? accounts : [];
  if (!list.length) return candidate?.displayName ?? '';
  const names = {};
  for (const acc of list) {
    const label = String(acc.displayName ?? '').trim();
    if (acc.platform && label) names[acc.platform.toLowerCase()] ||= label;
  }
  const savedOrder = typeof repo?.nameSourceOrder === 'function' ? repo.nameSourceOrder() : [];
  const order = [...savedOrder, ...artistSites(list.map((acc) => acc.platform))];
  return resolveStandardName(names, order).name ?? candidate?.displayName ?? '';
}
