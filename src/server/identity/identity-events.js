const BINDING_REMOVED = 'binding_removed';
const ARTIST_REMOVED = 'artist_removed';
const artistSubject = (id) => `artist:${id}`;
const lifetimeDetail = (subject) => `lifetime:${subject}`;

export function createIdentityEvents(db) {
  function addEvent(kind, subject, detail = '') {
    const info = db.prepare('INSERT INTO identity_event (kind, subject, detail) VALUES (?, ?, ?)')
      .run(kind, subject, detail);
    return Number(info.lastInsertRowid);
  }

  function listEvents(kind) {
    const fields = 'SELECT id, kind, subject, detail, at FROM identity_event';
    return kind
      ? db.prepare(`${fields} WHERE kind = ? ORDER BY id`).all(kind)
      : db.prepare(`${fields} ORDER BY id`).all();
  }

  function recordArtistRemoval(artistId) {
    addEvent(ARTIST_REMOVED, artistSubject(artistId));
  }

  function artistRemovalBoundary(artistId) {
    return db.prepare('SELECT COALESCE(MAX(id), 0) AS id FROM identity_event WHERE kind = ? AND subject = ?')
      .get(ARTIST_REMOVED, artistSubject(artistId)).id;
  }

  function removalDetail(subject, platform) {
    return `${lifetimeDetail(subject)}:platform:${platform}`;
  }

  function recordBindingRemoval(accountId, artistId, platform) {
    addEvent(BINDING_REMOVED, `account:${accountId}`, removalDetail(artistSubject(artistId), platform));
  }

  function hasBindingRemoval(artistId, platform) {
    const subject = artistSubject(artistId);
    // Historical events without a platform still protect the entire artist.
    return Boolean(db.prepare(`SELECT 1 FROM identity_event
      WHERE kind = ? AND detail IN (?, ?, ?) AND id > ?
      LIMIT 1`).get(BINDING_REMOVED, removalDetail(subject, platform),
      lifetimeDetail(subject), subject, artistRemovalBoundary(artistId)));
  }

  function hasEvent(kind, subject, detail) {
    return Boolean(db.prepare('SELECT 1 FROM identity_event WHERE kind=? AND subject=? AND detail=? LIMIT 1')
      .get(kind, subject, detail));
  }

  return { addEvent, listEvents, hasEvent, recordArtistRemoval, artistRemovalBoundary, recordBindingRemoval, hasBindingRemoval };
}
