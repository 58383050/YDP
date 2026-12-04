-- B05 M5 相似域表（方案 §3 状态持有者登记表）。唯一写者＝similarity/repository.js。
-- 轮次＝同画师一轮相似度检索（GM-319/320）：建轮冻结成员与相关抓取轮身份，完成时写完成序。
-- 页对事实＝无序页对唯一（GM-302）；簇＝页级成员（GM-031/032/033/034/070/136）。
-- 不存定位时间（按展示来源日期现读派生），不存全序快照（完成重排只比较两份实际全序）。

CREATE TABLE similarity_round (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed')),
  related_round_id INTEGER,
  created_at INTEGER NOT NULL,
  completed_at INTEGER,
  completed_seq INTEGER,
  reordered INTEGER,
  UNIQUE (artist_id, related_round_id)
);
CREATE INDEX idx_similarity_round_artist ON similarity_round (artist_id);

CREATE TABLE similarity_round_page (
  round_id INTEGER NOT NULL REFERENCES similarity_round(id),
  work_id INTEGER NOT NULL,
  page_key TEXT,
  qualified_new INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (round_id, work_id, page_key)
);

CREATE TABLE similarity_pair (
  artist_id INTEGER NOT NULL,
  round_id INTEGER,
  work_id INTEGER NOT NULL,
  page_key TEXT,
  peer_work_id INTEGER NOT NULL,
  peer_page_key TEXT,
  pair_result TEXT CHECK (pair_result IN ('match', 'no_match')),
  pair_state TEXT NOT NULL CHECK (pair_state IN ('completed', 'failed')),
  pair_origin TEXT NOT NULL CHECK (pair_origin IN ('new', 'reused', 'admission')),
  reason TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (work_id, page_key, peer_work_id, peer_page_key)
);
CREATE INDEX idx_similarity_pair_artist ON similarity_pair (artist_id);
CREATE INDEX idx_similarity_pair_round ON similarity_pair (round_id);
CREATE UNIQUE INDEX idx_similarity_pair_key ON similarity_pair (work_id, ifnull(page_key, ''), peer_work_id, ifnull(peer_page_key, ''));

CREATE TABLE similarity_cluster (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  round_id INTEGER NOT NULL REFERENCES similarity_round(id),
  artist_id INTEGER NOT NULL,
  anchor_work_id INTEGER NOT NULL,
  anchor_page_key TEXT
);

CREATE TABLE similarity_cluster_member (
  cluster_id INTEGER NOT NULL REFERENCES similarity_cluster(id),
  work_id INTEGER NOT NULL,
  page_key TEXT,
  qualified_new INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (cluster_id, work_id, page_key)
);
