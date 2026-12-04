import { conflict } from '../errors.js';

export function findWork(db, rows, id) {
  const ids = new Set();
  for (const source of rows.work_source ?? []) {
    if (source.work_id !== id) continue;
    const existing = db.prepare('SELECT work_id FROM work_source WHERE source = ? AND source_pid = ?')
      .get(source.source, source.source_pid);
    if (existing) ids.add(existing.work_id);
  }
  if (ids.size > 1) throw conflict('import_conflict');
  const [workId] = ids;
  return workId;
}

export function preventHistoricalVersionPromotion(db, row) {
  const latest = db.prepare(`SELECT created_at FROM work_version
    WHERE work_id = ? AND source = ? AND source_pid = ? AND page_key IS ?
    ORDER BY id DESC LIMIT 1`).get(row.work_id, row.source, row.source_pid, row.page_key ?? null);
  if (latest && latest.created_at > row.created_at) throw conflict('import_conflict');
  return row;
}
