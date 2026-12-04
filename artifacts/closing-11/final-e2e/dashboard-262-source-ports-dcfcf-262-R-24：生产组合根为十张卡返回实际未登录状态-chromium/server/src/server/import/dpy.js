export function advanceImportedBoundary(db, existing, row) {
  const postedAt = id => db.prepare('SELECT posted_at FROM work_source WHERE work_id = ? AND source = ?')
    .get(id, row.platform)?.posted_at;
  const importedDate = postedAt(row.boundary_work_id);
  const existingDate = postedAt(existing.boundary_work_id);
  if (row.updated_at > existing.updated_at && importedDate != null && existingDate != null && importedDate > existingDate) {
    db.prepare('UPDATE dpy_marker SET boundary_work_id = ?, updated_at = ? WHERE artist_id = ? AND platform = ?')
      .run(row.boundary_work_id, row.updated_at, row.artist_id, row.platform);
  }
}
