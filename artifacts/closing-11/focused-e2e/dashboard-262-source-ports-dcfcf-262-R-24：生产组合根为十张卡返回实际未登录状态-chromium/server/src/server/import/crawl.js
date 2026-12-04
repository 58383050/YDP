import { createHash } from 'node:crypto';

export function mapCrawlBatch(db, row) {
  const existing = db.prepare('SELECT kind, status, started_at, ended_at FROM crawl_round WHERE batch_id = ?')
    .get(row.batch_id);
  if (!existing || Object.entries(existing).every(([key, value]) => row[key] === value)) return row;
  const identity = [row.batch_id, row.kind, row.status, row.started_at, row.ended_at];
  const signature = createHash('sha256').update(JSON.stringify(identity)).digest('hex');
  return { ...row, batch_id: 'import-' + signature };
}
