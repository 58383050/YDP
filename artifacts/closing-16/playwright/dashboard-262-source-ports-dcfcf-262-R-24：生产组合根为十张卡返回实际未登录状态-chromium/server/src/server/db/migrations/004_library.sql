-- 本地图库域表（§4：只建表、主键/唯一键；非键列由具体 seq 的后续迁移追加）
CREATE TABLE library_config (
  id INTEGER PRIMARY KEY CHECK (id = 1)
);
CREATE TABLE artist_folder (
  artist_id INTEGER PRIMARY KEY
);
CREATE TABLE local_file (
  id INTEGER PRIMARY KEY,
  artist_id INTEGER NOT NULL,
  rel_path TEXT NOT NULL,
  UNIQUE (artist_id, rel_path)
);
CREATE TABLE library_repair (
  id INTEGER PRIMARY KEY
);
