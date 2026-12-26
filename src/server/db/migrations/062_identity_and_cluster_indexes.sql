-- 062: 补齐 similarity_cluster / identity_event / binding_candidate 高频按轮、按事件键与按画师查询索引。
CREATE INDEX IF NOT EXISTS idx_similarity_cluster_round
  ON similarity_cluster (round_id);

CREATE INDEX IF NOT EXISTS idx_identity_event_kind_subject
  ON identity_event (kind, subject);

CREATE INDEX IF NOT EXISTS idx_identity_event_kind_detail
  ON identity_event (kind, detail);

CREATE INDEX IF NOT EXISTS idx_binding_candidate_artist
  ON binding_candidate (artist_id);
