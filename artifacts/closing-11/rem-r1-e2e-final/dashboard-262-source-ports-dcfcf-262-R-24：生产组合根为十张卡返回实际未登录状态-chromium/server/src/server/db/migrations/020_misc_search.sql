-- B09 第二段：杂图搜图的批次与逐图结果（seq 525/526）。唯一写者＝misc-search/repository.js。
-- 只存「搜图任务自身」的事实：批次根目录、逐图内容指纹、逐图结论与其证据。
-- 不存原图、不写图库目录、不碰 vendor 旧状态文件（526 只限新版搜图结果）。
-- 同一事实只存一处：内容指纹只有 content_sha256；已核实结论只在 verified_* 三列 + original_url；
-- 逐站查询状态（attempts/notQueried）只存 evidence，已决与未决都保留；未决行不得带已核实画师（见两条 CHECK）。
CREATE TABLE misc_search_batch (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  root_path TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at INTEGER NOT NULL,
  closed_at INTEGER
);

CREATE TABLE misc_search_image (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id INTEGER NOT NULL REFERENCES misc_search_batch(id),
  ordinal INTEGER NOT NULL,
  rel_path TEXT NOT NULL,
  content_sha256 TEXT NOT NULL,
  -- 未决/已决的唯一判定：verified 是「可靠来源核实且本图处理完成」的已决态；
  -- pending（未处理）、no_match（待人工判断）、conflict（候选冲突）、failed（限流/网络待重试）均为未决。
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'verified', 'no_match', 'conflict', 'failed')),
  verified_source_id TEXT,
  verified_artist_id TEXT,
  verified_artist_name TEXT,
  original_url TEXT,
  failure_reason TEXT,
  evidence TEXT,
  updated_at INTEGER NOT NULL,
  UNIQUE (batch_id, rel_path),
  CHECK (status <> 'verified' OR (verified_artist_id IS NOT NULL AND original_url IS NOT NULL)),
  CHECK (status = 'verified' OR verified_artist_id IS NULL)
);

CREATE INDEX idx_misc_search_image_batch ON misc_search_image (batch_id, ordinal);
