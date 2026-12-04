import { conflict } from '../errors.js';

export function findArtist(db, rows, id) {
  const ids = new Set();
  for (const account of rows.account ?? []) {
    if (account.artist_id !== id) continue;
    for (const match of db.prepare(
      'SELECT artist_id FROM account WHERE platform = ? AND account_uid = ?',
    ).all(account.platform, account.account_uid)) ids.add(match.artist_id);
  }
  if (ids.size > 1) throw conflict('import_conflict');
  const [artistId] = ids;
  return artistId;
}

export function preserveCurrentName(db, row) {
  if (row.kind !== 'current') return row;
  const current = db.prepare("SELECT id FROM artist_name WHERE artist_id = ? AND kind = 'current'").get(row.artist_id);
  return current ? { ...row, kind: 'alias' } : row;
}
