-- Only the dense completed negatives leave the sparse exception/match index.
-- Stable ordinals make triangular addresses independent of future page additions.
CREATE TABLE similarity_page (
  artist_id INTEGER NOT NULL, ordinal INTEGER NOT NULL,
  work_id INTEGER NOT NULL, page_key TEXT,
  PRIMARY KEY(artist_id, ordinal)
);
CREATE UNIQUE INDEX similarity_page_identity ON similarity_page(work_id, ifnull(page_key,''), artist_id);
CREATE TABLE similarity_tile (
  artist_id INTEGER NOT NULL, block INTEGER NOT NULL,
  digest TEXT NOT NULL, bits BLOB NOT NULL CHECK(length(bits)=1024),
  history BLOB NOT NULL, last_time INTEGER NOT NULL, last_round INTEGER NOT NULL,
  PRIMARY KEY(artist_id, block)
);

-- Capture the pre-upgrade upper bound. Newly written rows already use the new format.
CREATE TABLE similarity_conversion (cursor INTEGER NOT NULL, ceiling INTEGER NOT NULL);
INSERT INTO similarity_conversion SELECT 0,max(rowid) FROM similarity_pair HAVING max(rowid)>0;
