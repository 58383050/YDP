// Pixiv leads from Y/D artist record urls and wiki external links.
// A link only names an account or a work; verification and conflict arbitration
// stay in startup-discovery.js. No link is trusted as a binding by itself.
import { parseHomepageUrl } from '../platform/profile.js';
import { workLinkOf } from '../platform/source-url.js';
import { onlyParticipation } from './candidate-reads.js';
import { EXACT_FOLDER } from './binding.js';
import { baseOrder } from '../platform/priority.js';

// 空目录没有可供交叉比对的作品。Y 的规范 Wiki 和同名记录共用一个 UID。
async function emptyFolderMatch({ repo, artistId, name, readLinks, verifyPixivAccount, isCurrent }) {
  const miss = { batches: [], retry: false };
  const names = repo.currentSourceNames(artistId);
  for (const platform of baseOrder('name')) {
    if (!isCurrent()) return miss;
    let accountUid;
    let displayName = name;
    let wiki = false;
    if (platform === 'P') {
      const leads = repo.listArtistCandidates(artistId).filter(c =>
        c.platform === 'P' && c.status === 'pending' && c.display_name === name);
      if (leads.length !== 1) return miss;
      const checked = await verifyPixivAccount(leads[0].account_uid);
      if (checked.retry) return { ...miss, retry: true };
      if (!checked.ok || checked.name !== name || checked.uid !== leads[0].account_uid) return miss;
      accountUid = checked.uid;
    } else {
      if (platform === 'Y' && names.ywiki === name && names.y) displayName = names.y;
      const links = await readLinks({ platform, name:displayName });
      if (!links.recordId) {
        if (links.retry) return { ...miss, retry: true };
        continue;
      }
      accountUid = links.recordId;
      wiki = platform === 'Y' && links.wikiOutcome === 'ok' && displayName === name;
    }
    const evidence = [{ kind:EXACT_FOLDER, name, wiki }];
    if (platform !== 'P') evidence.push({ kind:'catalog_tag', tag:displayName });
    const folder = { artistId, platform, accountUid, displayName, evidence };
    return { batches:[{ source:platform, samples:[], results:[], folder }], retry:false };
  }
  return miss;
}

function uniqueProfile(links) {
  const clues = pixivClues([...links.urls, ...links.wikiUrls]);
  return clues.length === 1 && clues[0].kind === 'account' ? clues[0] : null;
}

function conflictsBoundPixiv(links, boundPixiv) {
  if (!boundPixiv.size || links.retry) return false;
  const pixivAccounts = pixivClues([...links.urls, ...links.wikiUrls]).filter(c => c.kind === 'account');
  return pixivAccounts.length > 0 && !pixivAccounts.some(c => boundPixiv.has(c.uid));
}

async function formerRecord({ repo, artistId, platform, name, readLinks, isCurrent, isDenied }) {
  const matches = new Map();
  for (const row of repo.listNames(artistId)) {
    if (row.kind !== 'former' || row.is_falsified || row.name === name) continue;
    if (!isCurrent()) return {};
    const links = await readLinks({ platform, name: row.name });
    if (links.retry) return { retry: true };
    if (!links.recordId || isDenied(links.recordId)) continue;
    const profile = uniqueProfile(links);
    if (!profile) continue;
    const folder = { artistId, platform, accountUid: links.recordId, displayName: row.name,
      evidence: [{ kind: 'catalog_tag', tag: row.name }] };
    matches.set(links.recordId, { source: platform, samples: [], results: [], sufficient: false,
      folder, profile, formerId: row.id });
  }
  return { batch: matches.size === 1 ? matches.values().next().value : undefined };
}

// An exact folder name nominates a record. Only its unique P profile can corroborate
// an independently bound owner inside the transaction. Never infer P from the name.
export async function folderBatches({
  repo, artistId, name, local, works, readLinks, folderPosts, lookup, isCurrent, verifyPixivAccount,
}) {
  const batches = [];
  let retry = false;
  if (!name) return { batches, retry };
  if (!works.size) return emptyFolderMatch({ repo, artistId, name, readLinks, verifyPixivAccount, isCurrent });
  const accounts = repo.listAccounts(artistId);
  const boundPixiv = new Set(accounts.filter(a => a.platform === 'P' && a.status === 'active').map(a => a.account_uid));
  const denied = repo.listArtistCandidates(artistId).filter(c => c.status === 'denied');
  const anchors = new Map();
  for (const { all } of works.values()) {
    for (const work of all) if (work.contentKey) anchors.set(work.contentKey, work);
  }
  const resultsBySite = await Promise.all(['Y', 'D'].map(async platform => {
    if (!isCurrent()) return;
    if (accounts.some(a => a.platform === platform)) return;
    const batch = local.find(b => b.source === platform);
    const isDenied = uid => denied.some(c => c.platform === platform && c.account_uid === uid);
    const candidates = (batch?.results.flatMap(r => r.candidates) ?? []).filter(c => !isDenied(c.accountUid));
    if (candidates.some(c => c.displayName === name)) return;
    const links = await readLinks({ platform, name });
    retry ||= links.retry;
    if (isCurrent() && !links.recordId && !links.retry && !batch?.retry && !candidates.length
      && accounts.some(account => account.platform === 'P')) {
      const former = await formerRecord({ repo, artistId, platform, name, readLinks, isCurrent, isDenied });
      retry ||= former.retry;
      return former.batch;
    }
    if (!isCurrent() || !links.recordId || isDenied(links.recordId) || candidates.some(c => c.accountUid === links.recordId)) return;
    if (conflictsBoundPixiv(links, boundPixiv)) return;
    const profile = !links.retry && !batch?.retry && !candidates.length ? uniqueProfile(links) : null;
    const folder = { artistId, platform, accountUid: links.recordId, displayName: name,
      evidence: [{ kind: 'catalog_tag', tag: name }, { kind: 'folder_name', name }] };
    const samples = [];
    const targets = [];
    const results = [];
    const posts = await folderPosts(platform, name, isCurrent);
    retry ||= posts.retry;
    for (const post of posts.works ?? []) {
      if (!isCurrent() || samples.length === 2) break;
      const anchor = anchors.get(post.contentKey);
      if (!anchor || !post.sourcePid || post.artistTag !== name || samples.includes(anchor)) continue;
      const target = { source: platform, id: post.sourcePid };
      const result = await lookup(target);
      retry ||= result.retry;
      if (result.outcome !== 'ok' || result.candidates.length !== 1
        || result.candidates[0].accountUid !== links.recordId || result.work.contentKey !== anchor.contentKey) continue;
      samples.push(anchor);
      targets.push(target);
      results.push(result);
    }
    return { source: platform, samples, targets, results, sufficient: false, folder, profile };
  }));
  batches.push(...resultsBySite.filter(Boolean));
  return { batches, retry };
}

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
export function artistRecords(repo, artistId, sites = ['Y', 'D']) {
  const records = new Map();
  const add = (platform, accountUid, displayName) => {
    if (!sites.includes(platform)) return;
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
    if (candidate.status !== 'pending' || onlyParticipation(candidate.evidence)) continue;
    // 纯同名线索不能在下一轮升级成可供 P 自动绑定的画师记录。
    if (candidate.evidence.every(e => ['folder_name', 'catalog_tag'].includes(e.kind))) continue;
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
