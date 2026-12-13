import path from 'node:path';
import { requireCandidate } from './account-guard.js';
import { denyCandidate, LOCAL_WORK_EVIDENCE } from './binding.js';
import { conflict } from '../errors.js';
import { parseFileWork, parseImageName, toFolderName } from '../library/naming.js';
import { withSplitFolder } from '../library/split-folder.js';
import { taggedSources } from '../platform/works/metadata.js';
import { createVersions } from '../platform/works/versions.js';
import { workLinkOf } from '../platform/source-url.js';
import { auxiliaryEgressOf } from '../platform/egress-ports.js';

function firstArtist({ tags, types }, circles) {
  return tags.find(tag => types[tag] === 'artist' && !circles.has(tag));
}

// 未入作品库的扫描文件只有文件名和候选线索。它们仅定位作品，不证明标签类型或顺位。
async function readCredits(client, source, id) {
  const options = { verifyId:true, egress:auxiliaryEgressOf(source) };
  const result = source === 'Y' ? await client.fetchPostTags({ id, ...options }) : await client.fetchPost(id, options);
  if (!result.ok) throw conflict('artist_tags_unavailable');
  if (source === 'Y') return { tags:result.orderedTags, types:result.tags, origin:result.work.originUrl };
  const tags = result.work.artistTag.split(/\s+/).filter(Boolean);
  return { tags, types:Object.fromEntries(tags.map(tag => [tag,'artist'])), origin:result.work.originUrl };
}

async function creditedFiles({ db, repo, library, platformClient }, candidate) {
  const source = candidate.platform;
  const tag = candidate.evidence.find(e => e.kind === 'catalog_tag')?.tag || candidate.display_name;
  const circles = new Set(['niliuchahui', ...repo.listSocieties().map(s => s.name)]);
  const localTag = toFolderName(tag).localName;
  const pids = source === 'P' ? createVersions(db).pixivWorksOf(candidate.account_uid) : null;
  const leads = new Map();
  const cache = new Map();
  if (!pids) {
    for (const facts of taggedSources(db, source, tag)) {
      if (!Object.keys(facts.types).length) continue;
      cache.set(facts.id, facts);
      const link = workLinkOf(facts.origin);
      if (link?.source === 'P' && firstArtist(facts, circles) === tag) leads.set('P:' + link.workId, facts.id);
    }
  }
  for (const e of candidate.evidence) {
    if (e.kind !== LOCAL_WORK_EVIDENCE.candidate) continue;
    const target = workLinkOf(e.url);
    if (target?.source === source) leads.set(e.source + ':' + e.workId, target.workId);
  }
  const matches = [];
  for (const file of library.repo.listAllFiles()) {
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
      facts = await readCredits(platformClient(source), source, id);
      cache.set(id, facts);
    }
    if (firstArtist(facts, circles) !== tag) continue;
    if (work.source !== source) {
      const link = workLinkOf(facts.origin);
      if (link?.source !== work.source || link.workId !== pid) continue;
    }
    matches.push({ file, yid:source === 'Y' ? id : null, pid:work.source === 'P' ? Number(pid) : null });
  }
  return matches;
}

export async function splitCandidate(options) {
  const { repo, assignOwner, library, id } = options;
  const candidate = requireCandidate(repo, id);
  const matches = await creditedFiles(options, candidate);
  return withSplitFolder(library, assign => denyCandidate(repo, id, {
    createIndependentArtist:true,
    assignFiles(artistId, current) {
      if (JSON.stringify(current) !== JSON.stringify(candidate)) throw conflict('candidate_changed');
      for (const { file, pid, yid } of matches) {
        const existing = library.repo.getFile(file.artist_id, file.rel_path);
        if (!existing?.present || existing.id !== file.id || existing.contentKey !== file.contentKey) {
          throw conflict('source_changed');
        }
        assignOwner({ pid, yid }, artistId);
      }
      assign(artistId, candidate.display_name || candidate.account_uid, matches.map(m => m.file));
    },
  }));
}
