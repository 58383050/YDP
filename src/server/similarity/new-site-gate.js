// #83/#84/#85 新站点全量相似度门控：
// 核验待入流新站作品（initial_site=1）的每一页是否已与该画师全部既有已发布作品（initial_site=0）的每一页
// 完成 similarity_pair 检索（completed 或对端封面永久不可得 cover_unavailable）。
import { createStatements } from '../db/statements.js';
import { createPageIdentity } from '../waterfall/page-identity.js';
import { canonicalPairKey } from './pairing.js';

export function createNewSiteSimilarityGate({ db }) {
  const { all } = createStatements(db);
  const { versionRowsOf, pageKeysOf } = createPageIdentity({ db });

  function pagesOfWork(workId, source) {
    const keys = pageKeysOf(versionRowsOf(workId));
    if (source === 'P') {
      return keys.filter((key) => key != null).map((pageKey) => ({ workId, pageKey }));
    }
    return (keys.length > 0 ? keys : [null]).map((pageKey) => ({ workId, pageKey }));
  }

  function listIncompleteWorkIds({ artistId, works }) {
    const incomplete = new Set();
    if (!works?.length) return incomplete;

    const existingRows = all(
      `SELECT DISTINCT work_id, source FROM crawl_work
        WHERE artist_id = ? AND initial_site = 0 AND release_state IN ('released', 'partial_released')`,
      artistId,
    );
    if (existingRows.length === 0) return incomplete;

    const existingPages = [];
    const seenExisting = new Set();
    for (const row of existingRows) {
      for (const page of pagesOfWork(row.work_id, row.source)) {
        const key = `${page.workId}|${page.pageKey ?? ''}`;
        if (seenExisting.has(key)) continue;
        seenExisting.add(key);
        existingPages.push(page);
      }
    }
    if (existingPages.length === 0) return incomplete;

    const newWorkIds = [...new Set(works.map((work) => work.work_id ?? work.workId))];
    const marks = newWorkIds.map(() => '?').join(', ');
    const pairRows = all(
      `SELECT work_id, page_key, peer_work_id, peer_page_key
         FROM similarity_pair
        WHERE artist_id = ?
          AND (pair_state = 'completed' OR (pair_state = 'failed' AND reason = 'cover_unavailable'))
          AND (work_id IN (${marks}) OR peer_work_id IN (${marks}))`,
      artistId, ...newWorkIds, ...newWorkIds,
    );
    const resolved = new Set();
    for (const row of pairRows) {
      const key = canonicalPairKey({
        workId: row.work_id,
        pageKey: row.page_key,
        peerWorkId: row.peer_work_id,
        peerPageKey: row.peer_page_key,
      });
      if (key) resolved.add(key);
    }

    for (const work of works) {
      const workId = work.work_id ?? work.workId;
      const pages = pagesOfWork(workId, work.source);
      if (pages.length === 0) {
        incomplete.add(workId);
        continue;
      }
      let missing = false;
      for (const page of pages) {
        for (const existing of existingPages) {
          const pairKey = canonicalPairKey({
            workId: page.workId,
            pageKey: page.pageKey,
            peerWorkId: existing.workId,
            peerPageKey: existing.pageKey,
          });
          if (pairKey && !resolved.has(pairKey)) {
            missing = true;
            break;
          }
        }
        if (missing) break;
      }
      if (missing) incomplete.add(workId);
    }
    return incomplete;
  }

  return { listIncompleteWorkIds };
}
