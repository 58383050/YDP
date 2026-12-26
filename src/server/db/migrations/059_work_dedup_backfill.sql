-- 059: 历史存量去重一次性回补进度表（断点续跑、跑完即止）。
-- 唯一写者＝similarity/dedup-backfill.js。
CREATE TABLE IF NOT EXISTS work_dedup_backfill_state (
  phase TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'done')),
  cursor_id INTEGER NOT NULL DEFAULT 0,
  sub_cursor_id INTEGER NOT NULL DEFAULT 0,
  processed INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
