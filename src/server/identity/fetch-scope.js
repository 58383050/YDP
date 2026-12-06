// artist_fetch_scope 的读写边界。身份事务仍由 identity repository 管理。
export function createFetchScopeRepository(db, onFetchScopeAdded) {
  return {
    addFetchScope(artistId, { enrollStartup = false } = {}) {
      const { changes } = db.prepare('INSERT OR IGNORE INTO artist_fetch_scope (artist_id) VALUES (?)').run(artistId);
      if (changes && enrollStartup && onFetchScopeAdded) queueMicrotask(() => onFetchScopeAdded(artistId));
    },
    getFetchScope(artistId) {
      return db.prepare('SELECT artist_id FROM artist_fetch_scope WHERE artist_id = ?').get(artistId) ?? null;
    },
    listFetchScope() {
      return db.prepare('SELECT artist_id FROM artist_fetch_scope ORDER BY artist_id').all().map(({ artist_id }) => artist_id);
    },
    removeFetchScope(artistId) {
      db.prepare('DELETE FROM artist_fetch_scope WHERE artist_id = ?').run(artistId);
    },
  };
}
