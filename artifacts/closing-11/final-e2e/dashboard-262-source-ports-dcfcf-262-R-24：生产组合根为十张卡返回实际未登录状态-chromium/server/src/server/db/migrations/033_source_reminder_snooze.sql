-- B08 M1（seq 1 服务端半区）：补充来源「暂无来源」提醒的人工暂缓。
-- 唯一写者＝notifications/repository.js；画师移除时随画师行一并清除。
CREATE TABLE source_reminder_snooze (
  artist_id INTEGER NOT NULL REFERENCES artist(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  snooze_count INTEGER NOT NULL,
  until_at INTEGER NOT NULL,
  UNIQUE (artist_id, platform)
);
