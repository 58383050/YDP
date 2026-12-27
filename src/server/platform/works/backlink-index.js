import { createRequire } from 'node:module';
const native = createRequire(import.meta.url)('../../native/kernel.node');
import { setImmediate as yieldToIO } from 'node:timers/promises';
import { pixivBacklinkOf, firstPartyBacklinkOf } from './pixiv-backlink.js';

// All admission instances on a connection share the same temporary index.
// Keep the cursor transactional too, so an outer rollback never skips source rows.
export function createBacklinkIndex(db) {
  db.exec(`CREATE TEMP TABLE IF NOT EXISTS pixiv_work (
    pid TEXT PRIMARY KEY, work_id INTEGER NOT NULL
  ) WITHOUT ROWID;
  CREATE TEMP TABLE IF NOT EXISTS origin_backlink (
    link_key TEXT PRIMARY KEY, work_id INTEGER NOT NULL
  ) WITHOUT ROWID;
  CREATE TEMP TABLE IF NOT EXISTS backlink_scan (id INTEGER PRIMARY KEY, after_id INTEGER);
  INSERT OR IGNORE INTO backlink_scan VALUES (1, 0)`);
  const cursor = db.prepare('SELECT after_id FROM temp.backlink_scan');
  const advance = db.prepare('UPDATE temp.backlink_scan SET after_id = ?');
  // Seek by rowid. The source index would sort all remaining candidates on every page.
  const rows = db.prepare(`SELECT id, source, origin_url AS originUrl, work_id FROM work_source NOT INDEXED
    WHERE id > ? AND source != 'P' AND origin_url IS NOT NULL ORDER BY id LIMIT ?`);
  const insert = db.prepare('INSERT OR IGNORE INTO temp.pixiv_work VALUES (?, ?)');
  const find = db.prepare('SELECT work_id FROM temp.pixiv_work WHERE pid = ?');
  const insertOrigin = db.prepare('INSERT OR IGNORE INTO temp.origin_backlink VALUES (?, ?)');
  const findOrigin = db.prepare('SELECT work_id FROM temp.origin_backlink WHERE link_key = ?');

  function resolve(row) {
    const pixiv = pixivBacklinkOf(row);
    if (pixiv) return pixiv;
    const fp = firstPartyBacklinkOf(row);
    if (fp) {
      insertOrigin.run(fp.exactKey ?? fp.postKey, row.work_id);
    }
    return null;
  }

  function step() {
    return native.step(cursor, rows, insert, advance, resolve, 256, null);
  }

  return {
    async warm(signal, yieldBackground = yieldToIO) {
      do {
        await yieldBackground();
      } while (!signal.aborted && step());
    },
    lookup(pid) {
      // On demand, stop at the first matching source in id order.
      for (;;) {
        const match = find.get(pid);
        if (match) return match;
        if (!step()) return find.get(pid);
      }
    },
    remember(pid, workId) {
      insert.run(pid, workId);
    },
    lookupOrigin(linkKey) {
      for (;;) {
        const match = findOrigin.get(linkKey);
        if (match) return match;
        if (!step()) return findOrigin.get(linkKey);
      }
    },
    rememberOrigin(linkKey, workId) {
      insertOrigin.run(linkKey, workId);
    },
  };
}
