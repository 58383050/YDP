// 一手站原图下载落盘真实 MD5 回填与精确对碰（第 2 步）：
// 1. 仅对非有损替代版（!lossy）回填缺失的 work_version.content_key；
// 2. 触发同 work 内 page_key IS NULL 待定页精确对碰（补齐 page_key + page_basis='md5_equal'）；
// 3. 触发同画师跨源（跨 work）MD5 精确对碰，写入 work_dedup_pair（decision='md5_equal'）。
import { withTransaction } from '../../db.js';
import { createDedupStore } from '../../similarity/dedup-store.js';

export function createContentKeyBackfill(db, { clock = Date.now, dedupStore = createDedupStore(db, { clock }) } = {}) {
  const versionById = db.prepare('SELECT * FROM work_version WHERE id = ?');
  const latestVersionOf = db.prepare(`
    SELECT * FROM work_version
     WHERE work_id = ? AND source = ? AND source_pid = ?
       AND ((? IS NULL AND page_key IS NULL) OR page_key = ?)
     ORDER BY id DESC LIMIT 1`);
  const fillContentKey = db.prepare('UPDATE work_version SET content_key = ? WHERE id = ? AND content_key IS NULL');
  const resolveSameWorkPending = db.prepare(`
    UPDATE work_version SET page_key = ?, page_basis = 'md5_equal'
     WHERE work_id = ? AND lower(content_key) = ? AND page_key IS NULL`);
  const namedPeerInWork = db.prepare(`
    SELECT page_key FROM work_version
     WHERE work_id = ? AND lower(content_key) = ? AND page_key IS NOT NULL
     ORDER BY id LIMIT 1`);
  const artistOfWork = db.prepare('SELECT artist_id FROM crawl_work WHERE work_id = ? ORDER BY id LIMIT 1');
  const sameArtistMd5Peers = db.prepare(`
    SELECT DISTINCT wv.work_id AS workId, wv.page_key AS pageKey, wv.source
      FROM work_version wv
      JOIN crawl_work cw ON cw.work_id = wv.work_id
     WHERE wv.content_key IN (?, ?)
       AND cw.artist_id = ?`);

  function backfill({ versionId = null, workId = null, source = null, sourcePid = null, pageKey = null, contentKey, artistId = null, lossy = 0 } = {}) {
    if (lossy || typeof contentKey !== 'string' || contentKey.trim() === '') {
      return { updated: false, resolvedPending: 0, crossWorkMatches: [] };
    }
    const md5 = contentKey.trim().toLowerCase();
    const md5Upper = md5.toUpperCase();

    return withTransaction(db, () => {
      let target = versionId != null ? versionById.get(versionId) : null;
      if (!target && workId != null && source != null && sourcePid != null) {
        const normPage = pageKey == null || pageKey === '' ? null : String(pageKey);
        target = latestVersionOf.get(workId, String(source).toUpperCase(), String(sourcePid), normPage, normPage);
      }
      if (!target) return { updated: false, resolvedPending: 0, crossWorkMatches: [] };

      let updated = false;
      if (target.content_key == null) {
        updated = fillContentKey.run(md5, target.id).changes > 0;
      }
      const effectiveMd5 = (target.content_key ?? md5).toLowerCase();
      const effectiveUpper = effectiveMd5.toUpperCase();

      // 触发 1：同 work 内 page_key IS NULL 待定页精确对碰。
      let targetPageKey = target.page_key ?? null;
      let resolvedPending = 0;
      if (targetPageKey != null) {
        resolvedPending = resolveSameWorkPending.run(targetPageKey, target.work_id, effectiveMd5).changes;
      } else {
        const named = namedPeerInWork.get(target.work_id, effectiveMd5);
        if (named?.page_key) {
          targetPageKey = named.page_key;
          resolvedPending = resolveSameWorkPending.run(targetPageKey, target.work_id, effectiveMd5).changes;
        }
      }

      // 触发 2：同画师跨源（跨 work）MD5 精确对碰。
      const ownerArtistId = artistId ?? artistOfWork.get(target.work_id)?.artist_id ?? null;
      const crossWorkMatches = [];
      if (ownerArtistId != null) {
        const peers = sameArtistMd5Peers.all(effectiveMd5, effectiveUpper, ownerArtistId);
        const seen = new Set();
        for (const peer of peers) {
          const peerPage = peer.pageKey ?? null;
          if (peer.workId === target.work_id && peerPage === targetPageKey) continue;
          const key = `${peer.workId}|${peerPage ?? ''}`;
          if (seen.has(key)) continue;
          seen.add(key);
          dedupStore.saveDecision({
            artistId: ownerArtistId,
            workId: target.work_id,
            pageKey: targetPageKey,
            peerWorkId: peer.workId,
            peerPageKey: peerPage,
            decision: 'md5_equal',
            basis: 'md5_backfill',
          });
          crossWorkMatches.push({ peerWorkId: peer.workId, peerPageKey: peerPage, peerSource: peer.source });
        }
      }

      return { updated, resolvedPending, crossWorkMatches };
    });
  }

  return { backfill };
}
