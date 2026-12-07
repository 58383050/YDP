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
