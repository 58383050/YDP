// 新站点入流已阅高水位（artist_new_site_ack）唯一权威读写模块与面板聚合只读面。
import { createStatements } from '../db/statements.js';
import { withTransaction } from '../db.js';

const ADVANCE_ACK_SQL = `INSERT INTO artist_new_site_ack (artist_id, ack_released_at) VALUES (?, ?)
  ON CONFLICT(artist_id) DO UPDATE SET ack_released_at = MAX(artist_new_site_ack.ack_released_at, excluded.ack_released_at)`;

// 与 released-facts.js#listReleased 保持唯一同一口径：仅统计由新站首次引入的新作品（老站已发布过的重复作品不计入）。
const FIRST_NEW_SITE_WHERE = `w.initial_site = 1
  AND w.release_state IN ('released', 'partial_released')
  AND w.released_at IS NOT NULL
  AND w.released_at > COALESCE(a.ack_released_at, 0)
  AND NOT EXISTS (
    SELECT 1 FROM crawl_work prior
     WHERE prior.work_id = w.work_id
       AND prior.artist_id = w.artist_id
       AND prior.release_state IN ('released', 'partial_released')
       AND (prior.round_id < w.round_id OR (prior.round_id = w.round_id AND prior.id < w.id))
  )`;

export function advanceArtistNewSiteAck(db, artistId, releasedAt) {
  if (!Number.isInteger(artistId) || artistId <= 0 || !Number.isFinite(releasedAt)) return;
  db.prepare(ADVANCE_ACK_SQL).run(artistId, Math.trunc(releasedAt));
}

export function createNewSiteAck(db) {
  const { one, all, run } = createStatements(db);

  function ackMap(artistIds) {
    const out = new Map();
    if (Array.isArray(artistIds)) {
      if (artistIds.length === 0) return out;
      const marks = artistIds.map(() => '?').join(', ');
      for (const row of all(`SELECT artist_id, ack_released_at FROM artist_new_site_ack WHERE artist_id IN (${marks})`, ...artistIds)) {
        out.set(row.artist_id, row.ack_released_at);
      }
      return out;
    }
    for (const row of all('SELECT artist_id, ack_released_at FROM artist_new_site_ack')) {
      out.set(row.artist_id, row.ack_released_at);
    }
    return out;
  }

  function latestUnreadReleasedAt(artistIds) {
    if (!Array.isArray(artistIds) || artistIds.length === 0) return null;
    const marks = artistIds.map(() => '?').join(', ');
    const row = one(
      `SELECT MAX(w.released_at) AS max_at
         FROM crawl_work w
         LEFT JOIN artist_new_site_ack a ON a.artist_id = w.artist_id
        WHERE w.artist_id IN (${marks})
          AND ${FIRST_NEW_SITE_WHERE}`,
      ...artistIds,
    );
    return row?.max_at ?? null;
  }

  function advanceAck({ artistIds, upToReleasedAt }) {
    const ts = Math.trunc(upToReleasedAt);
    const unique = [...new Set(artistIds)];
    withTransaction(db, () => {
      for (const artistId of unique) run(ADVANCE_ACK_SQL, artistId, ts);
    });
  }

  return { ackMap, latestUnreadReleasedAt, advanceAck };
}

// 画师面板单次聚合读面（走部分索引 idx_crawl_work_new_site / idx_crawl_work_owner，零 N+1）。
export function createArtistNewSiteRead(db) {
  const summaryRows = db.prepare(
    `SELECT w.artist_id AS artistId,
            COUNT(DISTINCT w.work_id) AS count,
            MAX(w.released_at) AS maxReleasedAt,
            GROUP_CONCAT(DISTINCT w.source) AS sourcesCsv
       FROM crawl_work w
       LEFT JOIN artist_new_site_ack a ON a.artist_id = w.artist_id
      WHERE ${FIRST_NEW_SITE_WHERE}
      GROUP BY w.artist_id`,
  ).all();

  const byArtist = new Map();
  for (const row of summaryRows) {
    const sources = row.sourcesCsv ? row.sourcesCsv.split(',').filter(Boolean).sort() : [];
    byArtist.set(row.artistId, {
      count: row.count,
      maxReleasedAt: row.maxReleasedAt,
      sources,
    });
  }

  const pendingArtists = new Set(
    db.prepare(
      `SELECT DISTINCT artist_id FROM crawl_work
        WHERE initial_site = 1 AND release_state IN ('candidate', 'gate_pending')
       UNION
       SELECT DISTINCT a.artist_id FROM account a
        WHERE a.status != 'archived' AND a.first_full_done = 0
          AND (
            EXISTS (SELECT 1 FROM account o WHERE o.artist_id = a.artist_id AND o.id != a.id AND o.status != 'archived' AND o.first_full_done = 1)
            OR EXISTS (SELECT 1 FROM local_file f WHERE f.artist_id = a.artist_id AND f.owned = 1)
          )`,
    ).all().map((row) => row.artist_id),
  );

  return (artistId) => {
    const newSiteWorks = byArtist.get(artistId);
    const hasPendingNewSite = pendingArtists.has(artistId);
    if (!newSiteWorks && !hasPendingNewSite) return null;
    return {
      ...(newSiteWorks && { newSiteWorks }),
      ...(hasPendingNewSite && { hasPendingNewSite: true }),
    };
  };
}
