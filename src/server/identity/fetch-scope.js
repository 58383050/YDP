// artist_fetch_scope 的读写边界。身份事务仍由 identity repository 管理。
export function createFetchScopeRepository(db, onFetchScopeAdded) {
  // @state-holder 当前仓储中尚待同轮跨站仲裁的新成员。移除时取消，不能转给复用的 ID。
  const held = new Map();
  // @state-holder 同一事务内建档与新增账号只唤醒一次。
  const scheduled = new Set();
  const getFetchScope = artistId => db.prepare('SELECT artist_id FROM artist_fetch_scope WHERE artist_id = ?').get(artistId) ?? null;
  function notify(artistId) {
    if (!onFetchScopeAdded || scheduled.has(artistId)) return;
    scheduled.add(artistId);
    queueMicrotask(() => {
      scheduled.delete(artistId);
      if (!held.has(artistId) && getFetchScope(artistId)) {
        onFetchScopeAdded(artistId);
      }
    });
  }
  return {
    holdStartupEnrollment(artistId) {
      if (this.getFetchScope(artistId)) return;
      const release = () => {
        if (held.get(artistId) !== release) return;
        held.delete(artistId);
        if (this.getFetchScope(artistId)) notify(artistId);
      };
      held.set(artistId, release);
      return release;
    },
    addFetchScope(artistId, { enrollStartup = false } = {}) {
      db.prepare('INSERT OR IGNORE INTO artist_fetch_scope (artist_id) VALUES (?)').run(artistId);
      if (enrollStartup && !held.has(artistId)) notify(artistId);
    },
    getFetchScope,
    listFetchScope() {
      return db.prepare('SELECT artist_id FROM artist_fetch_scope ORDER BY artist_id').all()
        .map(({ artist_id }) => artist_id).filter(id => !held.has(id));
    },
    removeFetchScope(artistId) {
      held.delete(artistId);
      db.prepare('DELETE FROM artist_fetch_scope WHERE artist_id = ?').run(artistId);
    },
  };
}
