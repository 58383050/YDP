// 补源提醒暂缓的导入合并：[选择] 只前进——次数与到期时刻各取两边较大者，导入不让提醒提前复现。
export function advanceImportedSnooze(db, existing, row) {
  db.prepare(
    `UPDATE source_reminder_snooze SET snooze_count = MAX(snooze_count, ?), until_at = MAX(until_at, ?)
      WHERE artist_id = ? AND platform = ?`,
  ).run(row.snooze_count, row.until_at, existing.artist_id, existing.platform);
}
