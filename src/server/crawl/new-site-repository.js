// 新站点判定与全量相似度门控读面（从 crawl/repository.js 按问题边界拆出，保持单文件 <= 20 KB）。
export function createNewSiteRepository({ one, all }) {
  return {
    // 已有旧站/旧图判定：用于界定“已有画师新增站点”的新站图（initial_site=1）；新画师首抓不标。
    artistHasPriorSiteOrWorks(artistId) {
      return one(
        `SELECT EXISTS(
          SELECT 1 FROM account WHERE artist_id = ? AND status != 'archived' AND first_full_done = 1
        ) OR EXISTS(
          SELECT 1 FROM crawl_work WHERE artist_id = ? AND release_state IN ('released', 'partial_released') AND initial_site = 0
        ) OR EXISTS(
          SELECT 1 FROM local_file WHERE artist_id = ? AND owned = 1
        ) AS has_prior`,
        artistId, artistId, artistId,
      ).has_prior === 1;
    },
    listPendingNewSiteWorks(artistId) {
      if (artistId !== undefined) {
        return all(
          `SELECT round_id, artist_id, source, work_id, release_state FROM crawl_work
            WHERE artist_id = ? AND initial_site = 1 AND release_state IN ('candidate', 'gate_pending')`,
          artistId,
        );
      }
      return all(
        `SELECT round_id, artist_id, source, work_id, release_state FROM crawl_work
          WHERE initial_site = 1 AND release_state IN ('candidate', 'gate_pending')`,
      );
    },
    listIncompleteNewSiteSources(artistIds) {
      return all(
        "SELECT DISTINCT artist_id, platform AS source FROM account WHERE status != 'archived' AND first_full_done = 0 AND artist_id IN (SELECT value FROM json_each(?))",
        JSON.stringify(artistIds),
      );
    },
  };
}
