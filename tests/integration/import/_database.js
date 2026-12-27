import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer } from '../../helpers/server-contract.mjs';

let templatePromise = null;

// Lazily bootstrap one real server once to capture an authoritative empty migrated schema template.
async function getTemplateDbFile() {
  if (!templatePromise) {
    templatePromise = (async () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-import-tpl-'));
      const ctx = await startServer(null, { dir, prefix: 'r275-import-tpl-' });
      const tpl = path.join(dir, 'template.db');
      try {
        const db = ctx.openDb();
        // Remove startup open crawl_round so tests start with a clean empty managed database.
        db.exec('DELETE FROM crawl_round; DELETE FROM library_config; PRAGMA wal_checkpoint(TRUNCATE)');
        db.close();
        await ctx.stop();
        fs.copyFileSync(ctx.dbFile, tpl);
      } catch (err) {
        await ctx.cleanup();
        throw err;
      }
      process.once('exit', () => {
        try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* ignore */ }
      });
      return tpl;
    })();
  }
  return templatePromise;
}

export async function migrated(t) {
  const tpl = await getTemplateDbFile();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-import-db-'));
  const file = path.join(dir, 'r275.db');
  fs.copyFileSync(tpl, file);
  const db = new DatabaseSync(file);
  db.exec('PRAGMA busy_timeout = 5000');
  t.after(() => {
    try { db.close(); } catch { /* already closed */ }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  });
  return db;
}

// Convenience helper for tests that seed rows inside a startServer prepare hook.
export function clearTableData(db, tables) {
  db.exec('PRAGMA foreign_keys = OFF');
  for (const table of tables) db.exec(`DELETE FROM "${table}"`);
  db.exec('PRAGMA foreign_keys = ON');
}
