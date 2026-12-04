// 033 表 source_reminder_snooze 的运行期唯一读写点：画师×补充来源的暂缓次数与期限。
//（管理数据备份与导入按受管表清单处理该表，见 backup/format.js 与 import/tables.js。）
export function createSnoozeRepository(db) {
  return {
    get(artistId, platform) {
      return db
        .prepare(
          `SELECT snooze_count AS count, until_at AS until
             FROM source_reminder_snooze WHERE artist_id = ? AND platform = ?`,
        )
        .get(artistId, platform) ?? null;
    },
    upsert({ artistId, platform, count, until }) {
      db.prepare(
        `INSERT INTO source_reminder_snooze (artist_id, platform, snooze_count, until_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (artist_id, platform) DO UPDATE SET
           snooze_count = excluded.snooze_count, until_at = excluded.until_at`,
      ).run(artistId, platform, count, until);
    },
  };
}
