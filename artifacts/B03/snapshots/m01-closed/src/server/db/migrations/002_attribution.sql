-- 归属与审核域表（§4：只建表、主键/唯一键；非键列由具体 seq 的后续迁移追加）
CREATE TABLE work_attribution (
  pid INTEGER PRIMARY KEY
);
CREATE TABLE work_participant (
  pid INTEGER NOT NULL,
  artist_id INTEGER NOT NULL,
  PRIMARY KEY (pid, artist_id)
);
CREATE TABLE review_item (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  UNIQUE (kind, subject_key)
);
CREATE TABLE review_decision (
  id INTEGER PRIMARY KEY
);
CREATE TABLE ai_proposal (
  id INTEGER PRIMARY KEY
);
