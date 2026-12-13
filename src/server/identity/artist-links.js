// Pixiv leads from Y/D artist record urls and wiki external links.
// A link only names an account or a work; verification and conflict arbitration
// stay in startup-discovery.js. No link is trusted as a binding by itself.
import { parseHomepageUrl } from '../platform/profile.js';
import { workLinkOf } from '../platform/source-url.js';

const PIXIV_BASE = 'https://www.pixiv.net';

export function pixivClues(links = []) {
  const accounts = new Map();
  const works = new Map();
  for (const link of links) {
    if (typeof link !== 'string' || link === '') continue;
    const account = parseHomepageUrl(link, PIXIV_BASE);
    if (account?.platform === 'P') {
      accounts.set(account.stableUid, { kind: 'account', uid: account.stableUid, url: link });
      continue;
    }
    const work = workLinkOf(link);
    if (work?.source === 'P') works.set(work.workId, { kind: 'work', workId: work.workId, url: link });
  }
  return [...accounts.values(), ...works.values()];
}

// Y/D records available for link discovery: bound accounts and pending candidates
// both mean the artist record has been obtained or is being verified.
export function artistRecords(repo, artistId) {
  const records = new Map();
  const add = (platform, accountUid, displayName) => {
    if (platform !== 'Y' && platform !== 'D') return;
    const key = `${platform}:${accountUid}`;
    if (!records.has(key)) {
      records.set(key, { platform, id: String(accountUid), name: String(displayName ?? '') });
    }
  };
  const bound = new Set();
  for (const account of repo.listAccounts(artistId)) {
    bound.add(account.platform);
    add(account.platform, account.account_uid, account.display_name);
  }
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
