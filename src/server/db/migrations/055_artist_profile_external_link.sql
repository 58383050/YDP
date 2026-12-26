CREATE TABLE IF NOT EXISTS artist_profile_external_link (
  site TEXT NOT NULL,
  uid TEXT NOT NULL,
  profile_name TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  normalized_url TEXT NOT NULL,
  host TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (site, uid, normalized_url)
);
CREATE INDEX IF NOT EXISTS idx_artist_profile_external_link_host
  ON artist_profile_external_link (host, normalized_url);
CREATE INDEX IF NOT EXISTS idx_artist_profile_external_link_norm
  ON artist_profile_external_link (normalized_url, site, uid);
