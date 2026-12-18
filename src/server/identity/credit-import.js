import path from 'node:path';
import { parseFileWork, toFolderName } from '../library/naming.js';
import { createMetadata } from '../platform/works/metadata.js';
import { creditIndex } from './coop-credits.js';
import { resolveNamedArtist } from './input-resolve.js';
import { importCredit } from './split-candidate.js';

export function createCreditImport(options) {
  const { db, repo, library, clientFor, discoverArtist, publish } = options;
  const metadata = createMetadata(db);
  const stored = db.prepare(`SELECT work_id FROM work_source WHERE source = ? AND source_pid = ?`);
  const pending = new Map();

  async function identify(source, tag) {
    const key = source + ':' + tag;
    if (!pending.has(key)) {
      pending.set(key, resolveNamedArtist(source, tag, clientFor(source)).finally(() => pending.delete(key)));
    }
    const result = await pending.get(key);
    return result.candidates.find(candidate => candidate.displayName === tag && /^[1-9]\d*$/.test(candidate.accountUid));
  }

  function commit(candidate, matches) {
    const result = importCredit(options, candidate, matches);
    const owner = result.account.artist_id;
    if (result.created) discoverArtist(owner);
    if (result.created || matches.length) publish({ kind: 'identity' });
    return owner;
  }

  async function creditOwner({ tags, tagTypes, tagSource }) {
    if (!tagSource || tagSource === 'P' || !tagTypes) return;
    const { first, personId } = creditIndex(repo)({ tags, types: tagTypes }, tagSource);
    if (!first || personId != null) return personId;
    if (personId === null) return { deferred: true };
    const candidate = await identify(tagSource, first);
    return candidate ? commit(candidate, []) : { deferred: true };
  }

  async function splitLocal(artistId, read, isCurrent = () => true) {
    const folder = library.repo.getFolder(artistId)?.rel_path;
    const creditsOf = creditIndex(repo);
    const groups = new Map();
    const candidates = repo.listArtistCandidates(artistId).filter(row => row.status === 'pending');
    const accounts = repo.listAccounts(artistId);
    for (const file of library.repo.listFiles(artistId)) {
      if (!file.present) continue;
      const work = parseFileWork(path.basename(file.rel_path));
      if (!work || !['Y', 'D', 'P'].includes(work.source)) continue;
      const record = stored.get(work.source, work.sourcePid);
      let facts = record && metadata.tagFactsOf(record.work_id, { withSource: true });
      let source = facts?.source ?? work.source;
      let observed;
      if (!facts?.tags.length || !Object.keys(facts.types).length) {
        source = work.source;
        if (source === 'P' || !read) continue;
        observed = await read({ source, id: work.sourcePid, relPath: file.rel_path, contentKey: file.contentKey });
        if (!isCurrent()) return false;
        if (!observed.credits) continue;
        facts = observed.credits;
      }
      if (source === 'P') continue;
      const credits = creditsOf(facts, source);
      const { first, shared } = credits;
      if (!first || accounts.some(item => item.platform === source && item.status !== 'archived'
        && (item.catalogTag || item.display_name) === first)) continue;
      const { personId, groupIds } = credits;
      if (personId === null) continue;
      const key = source + ':' + first;
      if (!groups.has(key)) groups.set(key, { source, first, shared, personId, matches: [],
        candidate: observed?.candidates.find(item => item.displayName === first) });
      const group = groups.get(key);
      group.shared ||= shared;
      group.matches.push({ file, group: groupIds.includes(artistId) ? artistId : null,
        yid: work.source === 'Y' ? work.sourcePid : null, pid: work.source === 'P' ? Number(work.sourcePid) : null });
    }
    let changed = false;
    for (const { source, first, personId, shared, matches, candidate } of groups.values()) {
      if (toFolderName(first).localName === folder) continue;
      if (!shared && !personId && !accounts.some(item => item.platform === source)
        && !candidates.some(item => item.platform === source) && groups.size === 1) continue;
      const account = personId && repo.listAccounts(personId).find(item => item.platform === source
        && (item.catalogTag || item.display_name) === first && item.status !== 'archived');
      const resolved = account ? { platform: source, accountUid: account.account_uid, displayName: first,
        evidence: account.bindingEvidence } : candidate ?? await identify(source, first);
      if (!isCurrent()) break;
      if (!resolved) continue;
      commit(resolved, matches);
      changed = true;
    }
    return changed;
  }

  return { splitLocal, creditOwner };
}
