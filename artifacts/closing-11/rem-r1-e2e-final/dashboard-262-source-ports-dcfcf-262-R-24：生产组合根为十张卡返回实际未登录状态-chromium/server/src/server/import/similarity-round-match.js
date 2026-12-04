import { conflict } from '../errors.js';

function pageKey(workId, page) {
  return JSON.stringify([workId, page ?? null]);
}

function isSubset(source, target) {
  return [...source].every(page => target.has(page));
}

function canMatch(source, target) {
  return source.status !== 'completed' ||
    (target.status === 'completed' && source.completed_at === target.completed_at);
}

// Reserve unchanged memberships across the entire group before considering growth.
// The candidate list is captured before any incoming round is inserted.
function matchGroup(sources, targets, matched) {
  const available = new Set(targets);
  const ordered = [...sources].sort((a, b) => Number(b.status === 'completed') - Number(a.status === 'completed'));
  for (const source of ordered) {
    const target = [...available].find(target =>
      canMatch(source, target) && source.pages.size === target.pages.size && isSubset(source.pages, target.pages));
    if (!target) continue;
    matched.set(source.id, target.id);
    available.delete(target);
  }

  // Only accept an expanded membership when the remaining evidence is unambiguous.
  const pending = ordered.filter(source => !matched.has(source.id));
  const candidates = new Map(pending.map(source => [source.id, [...available].filter(target =>
    canMatch(source, target) && source.pages.size < target.pages.size && isSubset(source.pages, target.pages))]));
  for (const source of pending) {
    const options = candidates.get(source.id);
    if (options.length === 0) continue;
    const [target] = options;
    if (options.length !== 1 || pending.some(other => other !== source && candidates.get(other.id).includes(target))) {
      matched.set(source.id, null);
    } else {
      matched.set(source.id, target.id);
    }
  }
}

export function matchDetachedSimilarityRounds(db, rows, maps) {
  const groups = new Map();
  const pagesByRound = new Map();
  for (const page of rows.similarity_round_page ?? []) {
    const pages = pagesByRound.get(page.round_id) ?? new Set();
    pages.add(pageKey(maps.work.get(page.work_id), page.page_key));
    pagesByRound.set(page.round_id, pages);
  }
  for (const round of rows.similarity_round ?? []) {
    if (round.related_round_id != null) continue;
    const artistId = maps.artist.get(round.artist_id);
    const key = JSON.stringify([artistId, round.created_at]);
    const group = groups.get(key) ?? { artistId, createdAt: round.created_at, sources: [] };
    group.sources.push({ ...round, pages: pagesByRound.get(round.id) ?? new Set() });
    groups.set(key, group);
  }
  const matched = new Map();
  if (groups.size !== 0) {
    const findRounds = db.prepare(`SELECT id, status, completed_at FROM similarity_round
      WHERE artist_id = ? AND related_round_id IS NULL AND created_at = ? ORDER BY id`);
    const readPages = db.prepare('SELECT work_id, page_key FROM similarity_round_page WHERE round_id = ?');
    for (const { artistId, createdAt, sources } of groups.values()) {
      if (artistId == null) continue; // The merge reports a missing artist reference at its source row.
      const targets = findRounds.all(artistId, createdAt).map(round => ({
        ...round, pages: new Set(readPages.all(round.id).map(page => pageKey(page.work_id, page.page_key))),
      }));
      matchGroup(sources, targets, matched);
    }
  }
  return sourceId => {
    const id = matched.get(sourceId);
    if (id === null) throw conflict('import_conflict');
    return id;
  };
}
