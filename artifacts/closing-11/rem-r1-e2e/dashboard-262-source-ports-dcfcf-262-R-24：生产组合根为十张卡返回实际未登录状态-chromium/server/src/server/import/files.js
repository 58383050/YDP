import path from 'node:path';

export function normalizeImportedPath(_db, row) {
  const input = row.rel_path.replaceAll('\\', '/');
  const relPath = path.posix.normalize(input);
  if (relPath === '.' || relPath === '..' || relPath.startsWith('../') ||
      path.posix.isAbsolute(input) || /^[a-z]:/i.test(input) || input.includes('\0')) {
    throw new Error('invalid_library_relative_path');
  }
  return { ...row, rel_path: relPath };
}

export function mergeLocalFile(db, existing, row) {
  const conflict = ['version_id', 'content_key'].some(field =>
    existing[field] != null && row[field] != null && existing[field] !== row[field]);
  if (conflict) throw new Error('import_conflict');
  db.prepare(`UPDATE local_file SET owned = max(owned, ?),
    version_id = coalesce(version_id, ?), content_key = coalesce(content_key, ?) WHERE id = ?`)
    .run(row.owned, row.version_id ?? null, row.content_key ?? null, existing.id);
}
