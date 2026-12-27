export function createProfileTags(db, site) {
  db.exec(`CREATE TABLE IF NOT EXISTS artist_profile_ahead (
    site TEXT, name_id INTEGER, PRIMARY KEY(site, name_id))`);
  const pending = `name.id >= ? AND name.is_falsified = 0 AND NOT EXISTS (
    SELECT 1 FROM artist_profile_ahead WHERE site = ? AND name_id = name.id)`;
  const first = db.prepare(`SELECT name.id, name.name FROM artist_name name
    WHERE ${pending} ORDER BY name.id LIMIT 1`);
  const preferred = db.prepare(`SELECT name.id, name.name FROM artist_selection selection
    CROSS JOIN artist_name name ON name.artist_id = selection.artist_id
    WHERE ${pending} ORDER BY name.id LIMIT 1`);
  const remember = db.prepare('INSERT INTO artist_profile_ahead VALUES (?, ?)');
  const clear = db.prepare('DELETE FROM artist_profile_ahead WHERE site = ?');
  return {
    next(cursor) {
      const head = first.get(cursor, site);
      if (!head) return;
      const row = preferred.get(cursor, site) ?? head;
      const ahead = row.id !== head.id;
      return { ...row, ahead, next: String(ahead ? head.id : row.id + 1) };
    },
    commit(row) {
      if (!row) clear.run(site);
      else if (row.ahead) remember.run(site, row.id);
    },
  };
}
