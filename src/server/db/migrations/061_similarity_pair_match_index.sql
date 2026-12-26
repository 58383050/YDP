-- 加速 listCompletedPairFacts(artistId, { matchesOnly: true })，避免对千万级 similarity_pair 回表全扫。
CREATE INDEX IF NOT EXISTS idx_similarity_pair_artist_match
  ON similarity_pair(artist_id)
  WHERE pair_state = 'completed' AND pair_result = 'match';
