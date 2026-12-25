import path from 'node:path';
import { parseFileWork, toFolderName } from '../library/naming.js';
import { createMetadata } from '../platform/works/metadata.js';
import { createPriorityResolver } from '../platform/priority.js';
import { selectedFirst } from '../platform/artist-priority.js';
import { createSocietyServices } from './societies.js';
import { readCredits } from './work-artist.js';
import { creditIndex } from './coop-credits.js';
import { resolveNamedArtist } from './input-resolve.js';
import { queueCandidate } from './binding.js';
import { detachCatalogAccount, hasProfile, importCircle, importCredit, retainedAccount } from './split-candidate.js';

function boundCandidate(person, tag) {
  return { platform: person.platform, accountUid: person.account_uid, displayName: tag, evidence: person.bindingEvidence };
}

export function createCreditImport(options) {
  const { db, repo, library, clientFor, discoverArtist, publish } = options;
  const priority = createPriorityResolver(db);
  const metadata = createMetadata(db, { priority });
  const societies = createSocietyServices(repo);
  const stored = db.prepare(`SELECT work_id FROM work_source WHERE source = ? AND source_pid = ?`);
  const pending = new Map();

  async function identify(source, tag) {
    const key = source + ':' + tag;
    if (!pending.has(key)) {
      pending.set(key, resolveNamedArtist(source, tag, clientFor(source)).finally(() => pending.delete(key)));
    }
    const result = await pending.get(key);
    return result.candidates.find(candidate => candidate.displayName === tag);
  }

  function requestSplit(person, home, matches) {
    const { artist_id: artistId, platform, account_uid: accountUid } = person;
    const decided = repo.listArtistCandidates(artistId).some(row => row.platform === platform
      && row.account_uid === accountUid && row.status === 'confirmed'
      && row.evidence.some(e => e.kind === 'manual_split' && e.accountId === person.id && e.homeId === home.id));
    if (decided) return true;
    const evidence = [{ kind: 'manual_split', accountId: person.id, homeId: home.id,
      homeTag: home.catalogTag || home.display_name }];
    for (const { file } of matches) {
      const work = parseFileWork(path.basename(file.rel_path));
      evidence.push({ kind: 'split_work', source: work.source, workId: work.sourcePid });
    }
    const result = queueCandidate(repo, { artistId, platform, accountUid,
      displayName: person.catalogTag || person.display_name, evidence });
    if (result.changed) publish({ kind: 'identity' });
  }

  function commit(candidate, matches, splitFrom) {
    const result = importCredit(options, candidate, matches, splitFrom);
    const owner = result.account.artist_id;
    if (result.created || splitFrom || matches.some(({ file }) => file.artist_id !== owner)) discoverArtist(owner);
    if (result.created || splitFrom || matches.length) publish({ kind: 'identity' });
    return owner;
  }

  async function creditOwner({ workId, tags, tagTypes, tagSource, sources }) {
    const classified = repo.classifiedSources();
    if (!classified.has(tagSource) || !tags.length || !Object.keys(tagTypes).length) {
      tagSource = priority.pick('tag', site => classified.has(site) && sources.some(row => row.source === site));
      if (!tagSource) return;
      const { sourcePid } = sources.find(row => row.source === tagSource);
      // 显式下载要先确认归属，与后续取原图地址共用下载优先级。
      const read = egress => readCredits(clientFor(tagSource), tagSource, sourcePid, egress);
      const facts = clientFor.runSite
        ? await clientFor.runSite(tagSource, read, 'detail', undefined, { tierOf: () => 'download' })
        : await read();
      if (!facts?.ok) return { deferred: true };
      tags = facts.tags;
      tagTypes = facts.types;
      const record = { workId, source: tagSource, sourcePid, tags, tagTypes };
      societies.onTags(record);
      metadata.applyTagsFromVisit(record);
    }
    const { first, personId, person, circleOnly } = creditIndex(repo)({ tags, types: tagTypes }, tagSource);
    if (!first) return;
    if (personId === null) return { deferred: true };
    if (circleOnly) {
      if (personId != null) return personId;
      const owner = importCircle(options, first);
      publish({ kind: 'identity' });
      return owner;
    }
    if (person) {
      const anchor = retainedAccount(repo, library, person);
      if (anchor === null) return { deferred: true };
      if (!anchor) return personId;
      if (person.binding_origin === 'manual') return personId;
      return commit(boundCandidate(person, first), [], anchor);
    }
    const candidate = await identify(tagSource, first);
    return candidate ? commit(candidate, []) : { deferred: true };
  }

  async function splitLocal(artistId, read, isCurrent = () => true, { localOnly = false } = {}) {
    const folder = library.repo.getFolder(artistId)?.rel_path;
    const classified = repo.classifiedSources();
    const known = [];
    const missing = [];
    let incomplete = false;
    for (const file of library.repo.listFiles(artistId)) {
      if (!file.present) continue;
      const work = parseFileWork(path.basename(file.rel_path));
      if (!work) continue;
      const record = stored.get(work.source, work.sourcePid);
      const facts = record && metadata.tagFactsOf(record.work_id, { withSource: true });
      if (classified.has(facts?.source) && facts.tags.length && Object.keys(facts.types).length) {
        known.push({ file, work, facts, source: facts.source });
      } else if (classified.has(work.source)) {
        if (read && !localOnly) missing.push({ file, work, source: work.source });
        else incomplete = true;
      }
    }
    // 缓存与现场核实必须同轮仲裁，避免看不到另一半的原档署名或 UID 冲突。
    if (!isCurrent()) return false;
    for (const { file, work, source } of missing) {
      const observed = await read({ source, id: work.sourcePid, relPath: file.rel_path, contentKey: file.contentKey });
      if (!isCurrent()) return false;
      if (observed.credits) known.push({ file, work, source, facts: observed.credits, observed });
      else incomplete = true;
    }
    const hasExtraCatalog = !incomplete && repo.listAccounts(artistId).some(row => classified.has(row.platform)
      && row.status === 'active' && retainedAccount(repo, library, row));
    if (localOnly && !hasExtraCatalog) return false;
    return (known.length > 0 || hasExtraCatalog) && splitBatch(artistId, folder, known, isCurrent, incomplete, { localOnly });
  }

  async function splitBatch(artistId, folder, files, isCurrent, incomplete = false, { localOnly = false } = {}) {
    const creditsOf = creditIndex(repo);
    const groups = new Map();
    const homeTags = new Map();
    const disputed = new Set();
    const observedUids = new Map();
    for (const { file, work, facts, source, observed } of files) {
      const credits = creditsOf(facts, source);
      const { first, person } = credits;
      if (!first) continue;
      const key = source + ':' + first;
      const candidate = observed?.candidates.find(item => item.displayName === first);
      const knownUid = person?.account_uid ?? observedUids.get(key);
      if (candidate) observedUids.set(key, candidate.accountUid);
      if (person === null || (candidate && knownUid && candidate.accountUid !== knownUid)) {
        disputed.add(key);
        continue;
      }
      if (toFolderName(first).localName === folder) {
        homeTags.set(source, first);
        continue;
      }
      if (!groups.has(key)) groups.set(key, { source, first, facts, matches: [] });
      const group = groups.get(key);
      group.candidate ??= candidate;
      group.matches.push({ file, group: credits.groupIds.includes(artistId) ? artistId : null,
        yid: work.source === 'Y' ? work.sourcePid : null, pid: work.source === 'P' ? Number(work.sourcePid) : null });
    }
    for (const key of disputed) groups.delete(key);
    for (const [source, tag] of homeTags) {
      if (disputed.has(source + ':' + tag)) homeTags.delete(source);
    }
    const bound = new Set(repo.listAccounts(artistId).filter(row => row.status !== 'archived').map(row => row.platform));
    const awaiting = repo.listArtistCandidates(artistId).filter(row => row.status === 'pending');
    let changed = false;
    for (const { source, first, matches, candidate, facts } of groups.values()) {
      if (!isCurrent() || library.repo.getFolder(artistId)?.rel_path !== folder) break;
      const current = creditIndex(repo)(facts, source);
      const { person, circleOnly, personId: owner } = current;
      if (current.first !== first || owner === null || circleOnly) continue;
      const splitFrom = person && retainedAccount(repo, library, person, owner === artistId ? homeTags.get(source) : undefined);
      if (splitFrom === null || (owner === artistId && !splitFrom)) continue;
      if (localOnly && (!person || !splitFrom)) continue;
      if (splitFrom && disputed.has(source + ':' + (splitFrom.catalogTag || splitFrom.display_name))) continue;
      if (splitFrom && person.binding_origin === 'manual') {
        if (!localOnly) requestSplit(person, splitFrom, matches);
        continue;
      }
      // 普通未绑定目录先交建表仲裁，不能把两位首署作者提前各自建档。
      const leads = awaiting.filter(row => row.platform === source && row.display_name === first);
      if (!person && !creditsOf.isCircle(folder)) {
        if (bound.has(source) && leads.length) continue;
        // 有本档首署作品时，另一个人的社团作品还须有唯一、独立的站点标签线索。
        if (!bound.has(source) && !(homeTags.has(source) && current.groups.length && leads.length === 1
          && leads[0].evidence.some(e => e.kind === 'catalog_tag' && e.tag === first)
          && leads[0].evidence.every(e => e.kind === 'catalog_tag'))) continue;
      }
      const resolved = person ? boundCandidate(person, first) : candidate ?? await identify(source, first);
      if (!isCurrent() || library.repo.getFolder(artistId)?.rel_path !== folder) break;
      if (!resolved || leads.some(row => row.account_uid !== resolved.accountUid)) continue;
      try {
        commit(resolved, matches, splitFrom);
        changed = true;
      } catch (err) {
        console.warn(`splitBatch commit skipped artist=${artistId} tag=${first}:`, err?.message ?? err);
      }
    }
    if (!incomplete && isCurrent() && library.repo.getFolder(artistId)?.rel_path === folder) {
      const classified = repo.classifiedSources();
      for (const row of repo.listAccounts(artistId)) {
        if (!classified.has(row.platform) || row.status !== 'active') continue;
        if (!hasProfile(db, row.platform, row.account_uid)) continue;
        const splitFrom = retainedAccount(repo, library, row, homeTags.get(row.platform));
        if (!splitFrom) continue;
        if (disputed.has(row.platform + ':' + (row.catalogTag || row.display_name))
          || disputed.has(row.platform + ':' + (splitFrom.catalogTag || splitFrom.display_name))) continue;
        if (row.binding_origin === 'manual') continue;
        try {
          if (detachCatalogAccount(options, row, splitFrom)) {
            publish({ kind: 'identity' });
            changed = true;
          }
        } catch (err) {
          console.warn(`detachCatalogAccount skipped artist=${artistId} account=${row.id}:`, err?.message ?? err);
        }
      }
    }
    return changed;
  }

  // 启动早期零网络剥离通道：仅处理存在多条同图站活跃账号的画师，与 library_verify 全库扫描解耦。
  async function detachLocal(signal) {
    const classifiedList = [...repo.classifiedSources()];
    if (!classifiedList.length) return false;
    const marks = classifiedList.map(() => '?').join(', ');
    const candidateIds = db.prepare(
      `SELECT DISTINCT artist_id FROM account
        WHERE status = 'active' AND platform IN (${marks})
        GROUP BY artist_id, platform
       HAVING COUNT(*) >= 2`,
    ).all(...classifiedList).map((row) => row.artist_id);
    if (!candidateIds.length) return false;
    const ordered = selectedFirst(candidateIds, (id) => id, repo.listSelection());
    let anyChanged = false;
    for (const [index, artistId] of ordered.entries()) {
      if (signal?.aborted) break;
      if (index && index % 4 === 0) await new Promise(setImmediate);
      const lifetime = repo.getArtistLifetime(artistId);
      const isCurrent = () => !signal?.aborted && repo.getArtistLifetime(artistId) === lifetime;
      if (!isCurrent()) continue;
      try {
        if (await splitLocal(artistId, null, isCurrent, { localOnly: true })) anyChanged = true;
      } catch (err) {
        console.warn(`local catalog detach skipped artist=${artistId}:`, err?.message ?? err);
      }
    }
    return anyChanged;
  }

  return { splitLocal, detachLocal, creditOwner };
}
