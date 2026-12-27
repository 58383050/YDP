// 新站点已阅水位的导入合并：单调推进，只取两边较大者，不让已看新站图倒退复现。
export function advanceImportedNewSiteAck(db, existing, row) {
  db.prepare(
    `UPDATE artist_new_site_ack SET ack_released_at = MAX(ack_released_at, ?)
      WHERE artist_id = ?`,
  ).run(row.ack_released_at, existing.artist_id);
}
