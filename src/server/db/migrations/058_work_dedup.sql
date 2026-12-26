-- 058: 跨站图片大集合（页级去重事实）。唯一写者＝similarity/dedup-store.js。
-- decision:
--   'strong_dup'       — 跨不同平台强同图复核通过，自动并入同一图片大集合
--   'md5_equal'        — 真实 MD5 精确一致（含一手站落盘回填跨源对碰），自动并入同一图片大集合
--   'not_dup'          — 强同图复核判定为差分/不同图，不自动合并
--   'manual_merged'    — 人工确认合并为同图（允许同平台）
--   'manual_separated' — 人工标记为不同差分（阻止自动合并）
CREATE TABLE IF NOT EXISTS work_dedup_pair (
  artist_id INTEGER NOT NULL,
  work_id INTEGER NOT NULL,
  page_key TEXT,
  peer_work_id INTEGER NOT NULL,
  peer_page_key TEXT,
  decision TEXT NOT NULL CHECK (decision IN (
    'strong_dup', 'md5_equal', 'not_dup', 'manual_merged', 'manual_separated'
  )),
  basis TEXT NOT NULL,
  metrics_json TEXT,
  updated_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_work_dedup_pair_key
  ON work_dedup_pair (work_id, ifnull(page_key, ''), peer_work_id, ifnull(peer_page_key, ''));

CREATE INDEX IF NOT EXISTS idx_work_dedup_pair_artist_decision
  ON work_dedup_pair (artist_id, decision);
