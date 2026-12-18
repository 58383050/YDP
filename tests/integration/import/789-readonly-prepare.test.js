import { dropCrawlReadIndexes } from '../_pre-045.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { planImport } from '../../../src/server/import/plan.js';

test('preparation previews a real backup without modifying either database', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-import-'));
  const current = new DatabaseSync(':memory:');
  const old = new DatabaseSync(':memory:');
  t.after(() => {
    current.close();
    old.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  migrate(current);
  migrate(old);
  old.exec("INSERT INTO artist(id, status) VALUES (7, 'confirmed')");
  const { file } = createBackup({ db: old, backupDir: dir, kind: 'manual' });
  const before = fs.readFileSync(file);
  const { preview } = planImport({ db: current, file });
  assert.deepEqual(preview.counts.artist, { added: 1, merged: 0 });
  assert.deepEqual(fs.readFileSync(file), before);
  assert.equal(current.prepare('SELECT count(*) AS n FROM artist').get().n, 0);
  assert.equal(current.isTransaction, false);

  const legacy = new DatabaseSync(file);
  dropCrawlReadIndexes(legacy);
  legacy.exec(`
    DROP INDEX idx_crawl_claim;
    DROP INDEX idx_crawl_work_release;
    DROP INDEX idx_pair_identity;
    DROP TABLE site_port;
    DROP TABLE gallery_account_health;
    DROP INDEX idx_work_source_work;
    DROP TABLE port_account;
    DROP TABLE source_reminder_snooze;
    ALTER TABLE download_deferred DROP COLUMN force;
    ALTER TABLE library_config DROP COLUMN package_root;
    ALTER TABLE library_config DROP COLUMN backup_dir_source;
    ALTER TABLE review_item DROP COLUMN note_version;
    PRAGMA user_version = 31;
    UPDATE _backup_meta SET value = '31' WHERE key = 'schema_version';
  `);
  legacy.close();
  const beforeUpgrade = fs.readFileSync(file);
  assert.deepEqual(planImport({ db: current, file }).preview.counts.artist, { added: 1, merged: 0 });
  assert.deepEqual(fs.readFileSync(file), beforeUpgrade);
});
