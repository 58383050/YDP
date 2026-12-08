-- 136（G-CAND-143）：检查事实与发布候选解耦。既有作品本轮真实完成准入检查时仍须留在
-- 「实际检查」数里，但已成功配对的旧作不得重新进入本轮候选→待发布→发布集合。
-- release_state 增加 'checked'：本轮已检查、不参与发布（候选/待发布/已发布之外的事实态）。
-- SQLite 无法就地修改 CHECK，按 036 先例重建表；数据逐列原样搬移，不改写既有行。
ALTER TABLE crawl_work RENAME TO crawl_work_v36;

CREATE TABLE crawl_work (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  round_id INTEGER NOT NULL REFERENCES crawl_round(id),
  source TEXT NOT NULL,
  work_id INTEGER NOT NULL,
  artist_id INTEGER NOT NULL,
  release_state TEXT NOT NULL DEFAULT 'candidate'
    CHECK (release_state IN ('candidate', 'gate_pending', 'released', 'partial_released', 'checked')),
  created_at INTEGER NOT NULL,
  settlement TEXT NOT NULL DEFAULT 'pending_settle'
    CHECK (settlement IN ('pending_settle', 'settled', 'reopen')),
  UNIQUE (round_id, source, work_id)
);

INSERT INTO crawl_work (id, round_id, source, work_id, artist_id, release_state, created_at, settlement)
SELECT id, round_id, source, work_id, artist_id, release_state, created_at, settlement
FROM crawl_work_v36;

DROP TABLE crawl_work_v36;
