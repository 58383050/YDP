import path from 'node:path';
import { requireCandidate } from './account-guard.js';
import { autoAssociate, catalogConflict, createArtistFromIdentification, denyCandidate, LOCAL_WORK_EVIDENCE, unbindAccount, writeBinding } from './binding.js';
import { creditIndex } from './coop-credits.js';
import { createSocietyOwner } from './societies.js';
import { readCredits } from './work-artist.js';
import { conflict } from '../errors.js';
import { parseFileWork, parseImageName, toFolderName } from '../library/naming.js';
import { folderConflict, withSplitFolder } from '../library/split-folder.js';
import { taggedSources } from '../platform/works/metadata.js';
import { createVersions } from '../platform/works/versions.js';
import { workLinkOf } from '../platform/source-url.js';
import { auxiliaryEgressOf } from '../platform/egress-ports.js';

export function retainedAccount(repo, library, person, homeTag) {
  const accounts = repo.listAccounts(person.artist_id).filter(row => row.platform === person.platform && row.status === 'active');
  if (accounts.length < 2) return;
  const folder = library.repo.getFolder(person.artist_id)?.rel_path;
  const matches = accounts.filter(row => toFolderName(row.catalogTag || row.display_name).localName === folder);
  if (matches.length !== 1 || person.status !== 'active') return null;
  const [home] = matches;
  if (home.account_uid === person.account_uid) return;
  const verified = home.catalogTag || home.binding_origin === 'manual' || home.display_name === homeTag
    || home.bindingEvidence.some(item => item.kind === 'folder_name' && item.name === folder);
  return verified ? home : null;
}

function profileGeneration(db, site) {
  if (!db) return null;
  try {
    const row = db.prepare('SELECT generation FROM artist_profile_sync WHERE site=?').get(site);
    return row ? (row.generation > 0 ? row.generation : 1) : null;
  } catch {
    return null;
  }
}

export function hasProfile(db, site, uid) {
  const gen = profileGeneration(db, site);
  if (gen == null) return false;
  return Boolean(db.prepare('SELECT 1 FROM artist_profile WHERE site=? AND generation=? AND uid=?').get(site, gen, uid));
}

function profileLinkKeys(db, repo, site, uid) {
  const keys = new Set();
  const gen = profileGeneration(db, site);
  if (gen != null) {
    const rows = db.prepare(`SELECT lookup FROM artist_profile_key
      WHERE site=? AND generation=? AND uid=? AND kind='url' AND lookup IS NOT NULL`).all(site, gen, uid);
    for (const { lookup } of rows) keys.add(lookup.toLowerCase());
  }
  for (const { lookup } of repo.profilePages?.read(site, uid) ?? []) {
    if (lookup) keys.add(lookup.toLowerCase());
  }
  return keys;
}

const LINK_EVIDENCE = new Set(['cross_link', 'homepage_link']);

function reconcileSplitFirstParty({ db, repo }, oldArtistId, movedAccount, targetArtistId) {
  const movedKeys = profileLinkKeys(db, repo, movedAccount.platform, movedAccount.account_uid);
  if (!movedKeys.size) return false;
  const classified = repo.classifiedSources();
  const remaining = repo.listAccounts(oldArtistId).filter(row => row.status === 'active');
  const keptKeys = new Set();
  for (const row of remaining) {
    if (row.id === movedAccount.id || (row.platform !== 'P' && !classified.has(row.platform))) continue;
    for (const key of profileLinkKeys(db, repo, row.platform, row.account_uid)) keptKeys.add(key);
  }
  let changed = false;
  for (const row of remaining) {
    if (classified.has(row.platform) || row.binding_origin !== 'auto') continue;
    if (!row.bindingEvidence.length || !row.bindingEvidence.every(e => LINK_EVIDENCE.has(e.kind))) continue;
    const key = (row.platform + ':' + row.account_uid).toLowerCase();
    if (!movedKeys.has(key) || keptKeys.has(key)) continue;
    if (targetArtistId != null) {
      writeBinding(repo, {
        artistId: targetArtistId, platform: row.platform, accountUid: row.account_uid,
        displayName: row.display_name, evidence: row.bindingEvidence, origin: 'auto', splitFrom: movedAccount,
      });
    } else {
      unbindAccount(repo, row.id, { recordRemoval: false });
    }
    changed = true;
  }
  return changed;
}

export function detachCatalogAccount(options, account, splitFrom) {
  const { repo } = options;
  return repo.transaction(() => {
    const current = repo.getAccount(account.id);
    if (!current || current.artist_id !== splitFrom.artist_id || current.status !== 'active') return false;
    unbindAccount(repo, current.id, { recordRemoval: false, keepId: splitFrom.id });
    reconcileSplitFirstParty(options, splitFrom.artist_id, current, null);
    for (const row of repo.listArtistCandidates(splitFrom.artist_id)) {
      if (row.platform === current.platform && row.account_uid === current.account_uid && row.status === 'pending') {
        repo.setCandidateStatus(row.id, 'denied');
      }
    }
    return true;
  });
}

async function creditedFiles({ db, repo, library, platformClient }, candidate) {
  const source = candidate.platform;
  const tag = candidate.evidence.find(e => e.kind === 'catalog_tag')?.tag || candidate.display_name;
  const creditsOf = creditIndex(repo);
  const localTag = toFolderName(tag).localName;
  const pids = source === 'P' ? createVersions(db).pixivWorksOf(candidate.accountUid ?? candidate.account_uid) : null;
  const review = candidate.evidence.find(e => e.kind === 'manual_split');
  const leads = new Map();
  const cache = new Map();
  if (!pids) {
    for (const facts of taggedSources(db, source, tag)) {
      if (!Object.keys(facts.types).length) continue;
      cache.set(facts.id, facts);
      const link = workLinkOf(facts.origin);
      if (link?.source === 'P' && creditsOf(facts, source).first === tag) leads.set('P:' + link.workId, facts.id);
    }
  }
  for (const e of candidate.evidence) {
    if (e.kind === 'split_work' && e.source === source) leads.set(source + ':' + e.workId, e.workId);
    if (e.kind !== LOCAL_WORK_EVIDENCE.candidate) continue;
    const target = workLinkOf(e.url);
    if (target?.source === source) leads.set(e.source + ':' + e.workId, target.workId);
  }
  const matches = [];
  const files = review ? library.repo.listFiles(candidate.artist_id) : library.repo.listAllFiles();
  for (const file of files) {
    if (!file.present) continue;
    const base = path.basename(file.rel_path);
    const work = parseFileWork(base);
    if (!work) continue;
    const { sourcePid: pid } = work;
    const lead = leads.get(work.source + ':' + pid);
    if (source === 'P') {
      if (work.source === 'P' && pids.has(pid)) matches.push({ file, pid:Number(pid) });
      continue;
    }
    const id = work.source === source ? pid : lead;
    if (!id) continue;
    let facts = cache.get(id);
    if (!facts) {
      const parsed = parseImageName(base);
      if (!lead && !parsed.tags?.includes(localTag) && parsed.artist !== localTag) continue;
      facts = await readCredits(platformClient(source), source, id, auxiliaryEgressOf(source));
      if (!facts?.ok) throw conflict('artist_tags_unavailable');
      cache.set(id, facts);
    }
    const credits = creditsOf(facts, source);
    if (credits.first !== tag || credits.circleOnly) continue;
    const group = credits.groupIds.includes(file.artist_id) ? file.artist_id : null;
    if (work.source !== source) {
      const link = workLinkOf(facts.origin);
      if (link?.source !== work.source || link.workId !== pid) continue;
    }
    matches.push({ file, group, yid:source === 'Y' ? id : null, pid:work.source === 'P' ? Number(pid) : null });
  }
  return matches;
}

function transfer({ library, assignOwner }, assign, artistId, name, matches) {
  for (const { file, pid, yid, group } of matches) {
    const existing = library.repo.getFile(file.artist_id, file.rel_path);
    if (!existing?.present || existing.id !== file.id || existing.contentKey !== file.contentKey) {
      throw conflict('source_changed');
    }
    assignOwner({ pid, yid, group }, artistId);
  }
  assign(artistId, name, matches.map(m => m.file));
}

export function importCircle(options, name) {
  const { repo, library } = options;
  return withSplitFolder(library, assign => repo.transaction(() => {
    const artistId = createSocietyOwner(repo, name);
    assign(artistId, name, []);
    return artistId;
  }));
}

export function importCredit(options, candidate, matches, splitFrom) {
  const { repo, library } = options;
  if (matches.length) {
    const work = parseFileWork(path.basename(matches[0].file.rel_path));
    candidate = { ...candidate, evidence: [...candidate.evidence,
      { kind: LOCAL_WORK_EVIDENCE.verified, source: work.source, workId: work.sourcePid }] };
  }
  const { platform, accountUid, displayName } = candidate;
  const accounts = repo.listAccountsByPlatformUid(platform, accountUid);
  if (accounts.length > 1 || accounts[0]?.status === 'archived') throw conflict('账号已归档或存在多个归属，请先核对账号');
  const folderId = library.repo.findFolderByRelPath(toFolderName(displayName).localName)?.artist_id;
  if (splitFrom && (accounts[0]?.artist_id !== splitFrom.artist_id || folderId === splitFrom.artist_id
    || accounts[0].status !== 'active')) {
    throw conflict('source_changed');
  }
  return withSplitFolder(library, assign => repo.transaction(() => {
    let result;
    if (splitFrom) {
      const artistId = folderId ?? repo.createArtist();
      if (!folderId) repo.applyImportSelection(artistId);
      result = writeBinding(repo, { ...candidate, artistId, origin: accounts[0].binding_origin, splitFrom });
    } else if (!accounts.length && folderId) {
      result = autoAssociate(repo, { ...candidate, artistId: folderId });
    } else {
      result = createArtistFromIdentification(repo, [candidate])[0];
    }
    if (result.queued) {
      const folder = toFolderName(displayName).localName;
      throw catalogConflict(repo, folderId, platform, accountUid) ?? folderConflict(folder, folderId);
    }
    const artistId = result.account.artist_id;
    if (splitFrom) reconcileSplitFirstParty(options, splitFrom.artist_id, result.account, artistId);
    const moving = matches.filter(({ file }) => file.artist_id !== artistId);
    if (moving.length || !library.repo.getFolder(artistId)) {
      transfer(options, assign, artistId, repo.currentName(artistId) ?? displayName, moving);
    }
    const previousOwners = new Set(matches.map(({ file }) => file.artist_id));
    if (splitFrom) previousOwners.add(splitFrom.artist_id);
    for (const oldId of previousOwners) {
      for (const row of repo.listArtistCandidates(oldId)) {
        if (row.platform === platform && row.account_uid === accountUid && row.status === 'pending') {
          repo.setCandidateStatus(row.id, oldId === artistId ? 'confirmed' : 'denied');
        }
      }
    }
    return result;
  }));
}

export async function prepareCreditTransfer(options, candidate) {
  const matches = options.library && (candidate.platform === 'P'
    || candidate.evidence.some(item => item.kind === 'catalog_tag'))
    ? await creditedFiles(options, candidate) : [];
  return (assign, artistId, name) => transfer(options, assign, artistId, name,
    matches.filter(({ file }) => file.artist_id !== artistId));
}

export async function splitCandidate(options) {
  const { repo, library, id } = options;
  const candidate = requireCandidate(repo, id);
  const matches = await creditedFiles(options, candidate);
  const review = candidate.evidence.find(e => e.kind === 'manual_split');
  if (review) {
    const person = repo.getAccount(review.accountId);
    if (candidate.status !== 'pending' || JSON.stringify(requireCandidate(repo, id)) !== JSON.stringify(candidate)
      || person?.artist_id !== candidate.artist_id || person.binding_origin !== 'manual'
      || (person.catalogTag || person.display_name) !== candidate.display_name) throw conflict('source_changed');
    const home = retainedAccount(repo, library, person, review.homeTag);
    if (home?.id !== review.homeId || (home.catalogTag || home.display_name) !== review.homeTag
      || person.platform !== candidate.platform || person.account_uid !== candidate.account_uid
      || (!matches.length && candidate.evidence.some(e => e.kind === 'split_work'))) throw conflict('source_changed');
    const result = importCredit(options, { platform: person.platform, accountUid: person.account_uid,
      displayName: candidate.display_name, evidence: person.bindingEvidence }, matches, home);
    return { artistId: result.account.artist_id };
  }
  const name = candidate.display_name || candidate.account_uid;
  const targetArtistId = library.repo.findFolderByRelPath(toFolderName(name).localName)?.artist_id;
  if (targetArtistId === candidate.artist_id) throw folderConflict(toFolderName(name).localName, targetArtistId);
  if (targetArtistId) {
    const limit = catalogConflict(repo, targetArtistId, candidate.platform, candidate.account_uid);
    if (limit) throw limit;
  }
  return withSplitFolder(library, assign => denyCandidate(repo, id, {
    createIndependentArtist:true, targetArtistId,
    assignFiles(artistId, current) {
      if (JSON.stringify(current) !== JSON.stringify(candidate)) throw conflict('candidate_changed');
      transfer(options, assign, artistId, name, matches.filter(({ file }) => file.artist_id !== artistId));
    },
  }));
}
