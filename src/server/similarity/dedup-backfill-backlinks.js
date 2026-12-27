// 历史存量回链归同（Phase 2 唯一实现）：
// 仅在同画师、跨不同平台前提下，把历史未合并的 G/R34 Pixiv _pN 与非 Pixiv 一手回链
// 写入页级 work_dedup_pair（不改写旧 work_id）；同 work 下的 page_key IS NULL 按 pximg_p_url 补页。
import { createVersions } from '../platform/works/versions.js';
import { pixivBacklinkOf, firstPartyBacklinkOf } from '../platform/works/pixiv-backlink.js';
import { platformsDisjoint } from './dedup-sets.js';

export function createBacklinkBackfiller({ db, dedupStore, reconciler }) {
  const versions = createVersions(db);
  const findWorkSourceStmt = db.prepare(
    'SELECT work_id AS workId, source_pid AS sourcePid, image_count AS imageCount FROM work_source WHERE source = ? AND source_pid = ?',
  );
  const findFirstPartyPostStmt = db.prepare(
    'SELECT work_id AS workId, source_pid AS sourcePid, image_count AS imageCount FROM work_source WHERE source = ? AND source_pid >= ? AND source_pid < ?',
  );
  const hasWorkPageStmt = db.prepare(
    'SELECT 1 FROM work_version WHERE work_id = ? AND page_key = ? LIMIT 1',
  );
  const updateSameWorkPageStmt = db.prepare(
    `UPDATE work_version SET page_key = ?, page_basis = 'pximg_p_url'
      WHERE work_id = ? AND source = ? AND source_pid = ? AND page_key IS NULL`,
  );
  const contentKeyOfSourceStmt = db.prepare(
    'SELECT content_key AS contentKey FROM work_version WHERE work_id = ? AND source = ? AND source_pid = ? AND content_key IS NOT NULL ORDER BY id DESC LIMIT 1',
  );
  const resolveSameWorkMd5Stmt = db.prepare(
    `UPDATE work_version SET page_key = ?, page_basis = 'md5_equal'
      WHERE work_id = ? AND lower(content_key) = ? AND page_key IS NULL`,
  );
  const artistsOfWorkStmt = db.prepare(
    'SELECT DISTINCT artist_id AS artistId FROM crawl_work WHERE work_id = ?',
  );

  function createPass() {
    const exactPeers = new Map();
    const versionCache = new Map();
    const artistCache = new Map();
    const platformCache = new Map();

    function trimCaches() {
      if (versionCache.size > 4096) versionCache.clear();
      if (artistCache.size > 4096) artistCache.clear();
      if (platformCache.size > 4096) platformCache.clear();
    }

    function pageOfSource(workId, source, sourcePid) {
      let rows = versionCache.get(workId);
      if (!rows) {
        rows = versions.versionRows(workId);
        versionCache.set(workId, rows);
      }
      const matched = rows.filter((r) => r.source === source && String(r.sourcePid) === String(sourcePid));
      return { workId, pageKey: matched.length > 0 ? (matched.at(-1).pageKey ?? null) : null };
    }

    function artistsOf(workId) {
      let set = artistCache.get(workId);
      if (!set) {
        set = new Set(artistsOfWorkStmt.all(workId).map((r) => r.artistId));
        artistCache.set(workId, set);
      }
      return set;
    }

    function linkPages(left, right) {
      if (!left || !right) return;
      const leftPage = left.pageKey ?? null;
      const rightPage = right.pageKey ?? null;
      if (left.workId === right.workId && leftPage === rightPage) return;
      const artistsLeft = artistsOf(left.workId);
      if (artistsLeft.size === 0) return;
      const artistsRight = artistsOf(right.workId);
      const shared = [];
      for (const id of artistsLeft) {
        if (artistsRight.has(id)) shared.push(id);
      }
      if (shared.length === 0) return;
      const pA = reconciler.platformsOfPage(left.workId, leftPage, platformCache);
      const pB = reconciler.platformsOfPage(right.workId, rightPage, platformCache);
      if (!platformsDisjoint(pA, pB)) return;
      for (const artistId of shared) {
        if (dedupStore.getDecision({ workId: left.workId, pageKey: leftPage, peerWorkId: right.workId, peerPageKey: rightPage })) {
          continue;
        }
        dedupStore.saveDecision({
          artistId,
          workId: left.workId,
          pageKey: leftPage,
          peerWorkId: right.workId,
          peerPageKey: rightPage,
          decision: 'strong_dup',
          basis: 'backlink_backfill',
          metrics: { score: 1 },
        });
      }
    }

    function rememberExact(key, page) {
      let list = exactPeers.get(key);
      if (!list) {
        list = [];
        exactPeers.set(key, list);
      }
      for (const peer of list) linkPages(page, peer);
      list.push(page);
    }

    function processRow(row) {
      const pLink = pixivBacklinkOf(row);
      if (pLink?.page) {
        const pWork = findWorkSourceStmt.get('P', pLink.sourcePid);
        if (pWork && pWork.workId === row.workId) {
          const changed = updateSameWorkPageStmt.run(pLink.page, row.workId, row.source, row.sourcePid).changes;
          if (changed > 0) {
            versionCache.delete(row.workId);
            platformCache.clear();
            const ck = contentKeyOfSourceStmt.get(row.workId, row.source, row.sourcePid)?.contentKey;
            if (ck) resolveSameWorkMd5Stmt.run(pLink.page, row.workId, ck.toLowerCase());
          }
          return;
        }
        const selfPage = pageOfSource(row.workId, row.source, row.sourcePid);
        if (pWork && hasWorkPageStmt.get(pWork.workId, pLink.page)) {
          linkPages(selfPage, { workId: pWork.workId, pageKey: pLink.page });
        }
        rememberExact(`P:${pLink.sourcePid}:${pLink.page}`, selfPage);
        return;
      }
      if (pLink) return;
      const fpLink = firstPartyBacklinkOf(row);
      if (!fpLink) return;
      const selfPage = pageOfSource(row.workId, row.source, row.sourcePid);
      if (fpLink.exactPid != null) {
        const target = findWorkSourceStmt.get(fpLink.source, fpLink.exactPid);
        if (target && target.workId !== row.workId) {
          linkPages(selfPage, pageOfSource(target.workId, fpLink.source, target.sourcePid));
        }
        rememberExact(fpLink.exactKey, selfPage);
        return;
      }
      const fpRows = findFirstPartyPostStmt.all(fpLink.source, `${fpLink.sourcePid}!0`, `${fpLink.sourcePid}!:`);
      if (fpRows.length === 1 && (fpRows[0].imageCount == null || fpRows[0].imageCount === 1) && fpRows[0].workId !== row.workId) {
        linkPages(selfPage, pageOfSource(fpRows[0].workId, fpLink.source, fpRows[0].sourcePid));
      }
    }

    return { processRow, trimCaches };
  }

  return { createPass };
}
