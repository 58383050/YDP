-- 问题：G/R34 无独立画师主页表，需按画师名全页抓取 + 一手作品 MD5 反查凑齐 2 张独立作品才能自动绑定；
-- 新增探测记录表持久化已查过的标签名与 MD5（含单张命中结果），重启后跳过已查项避免重复占满站点队列，
-- 同时保留 1 张历史命中，后续新抓到第 2 张一手作品时可直接凑齐绑定。
CREATE TABLE IF NOT EXISTS booru_discovery_probe (
  site TEXT NOT NULL,
  artist_id INTEGER NOT NULL,
  probe_kind TEXT NOT NULL CHECK (probe_kind IN ('name', 'md5')),
  probe_key TEXT NOT NULL,
  work_id INTEGER,
  artist_tag TEXT,
  post_id TEXT,
  probed_at INTEGER NOT NULL,
  PRIMARY KEY (site, artist_id, probe_kind, probe_key)
);

CREATE INDEX IF NOT EXISTS idx_booru_discovery_probe_artist
  ON booru_discovery_probe (site, artist_id, probe_kind);
