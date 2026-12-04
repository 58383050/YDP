import { conflict } from '../errors.js';
import { normalizeImportedPath } from './files.js';

export function matchFileBackedVersions(db, rows, maps) {
  const filesByVersion = new Map();
  for (const file of rows.local_file ?? []) {
    if (file.version_id == null) continue;
    const files = filesByVersion.get(file.version_id) ?? [];
    files.push(file);
    filesByVersion.set(file.version_id, files);
  }
  const findVersion = db.prepare(`SELECT v.* FROM local_file f JOIN work_version v ON v.id = f.version_id
    WHERE f.artist_id = ? AND f.rel_path = ?`);
  const claimed = new Set();
  return (sourceId, version) => {
    if (version.content_key != null || version.resolution != null) return;
    const matches = new Set();
    for (const file of filesByVersion.get(sourceId) ?? []) {
      const artistId = maps.artist.get(file.artist_id);
      if (artistId == null) continue;
      const { rel_path: relPath } = normalizeImportedPath(db, file);
      const existing = findVersion.get(artistId, relPath);
      if (existing && Object.entries(version).every(([field, value]) => existing[field] === value)) {
        matches.add(existing.id);
      }
    }
    const [id] = matches;
    if (matches.size > 1 || claimed.has(id)) throw conflict('import_conflict');
    if (id != null) claimed.add(id);
    return id;
  };
}
