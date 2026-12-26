import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { startServer } from '../../helpers/server-contract.mjs';
import { backupDirOf, exportDbToBackup, runImportViaHttp } from './_backup-import.js';
import { migrated } from './_database.js';

function markAsDaily(file) {
  const copy = new DatabaseSync(file);
  try {
    copy.prepare("UPDATE _backup_meta SET value = 'daily' WHERE key = 'kind'").run();
  } finally {
    copy.close();
  }
}

for (const fails of [false, true]) {
  test(`seven ${fails ? 'failed' : 'successful'} imports keep five safety snapshots and leave daily backups alone`, async (t) => {
    const source = await migrated(t);
    if (fails) {
      source.exec(`INSERT INTO work(id, created_at) VALUES (1, 10);
        INSERT INTO work_source(work_id, source, source_pid) VALUES (1, 'Y', '88');
        INSERT INTO work_version(work_id, source, source_pid, resolution, created_at)
          VALUES (1, 'Y', '88', '100x100', 10);`);
    }
    const file = await exportDbToBackup(t, source);

    const srv = await startServer(t, {
      prefix: 'r275-766-',
      prepare: async ({ dbFile }) => {
        if (!fails) return;
        const target = await migrated(t);
        target.exec(`INSERT INTO work(id, created_at) VALUES (1, 20);
          INSERT INTO work_source(work_id, source, source_pid) VALUES (1, 'Y', '88');
          INSERT INTO work_version(work_id, source, source_pid, resolution, created_at)
            VALUES (1, 'Y', '88', '200x200', 20);`);
        target.exec('PRAGMA wal_checkpoint(TRUNCATE)');
        fs.copyFileSync(target.location(), dbFile);
      },
    });
    const backupDir = await backupDirOf(srv);
    // Ensure a daily backup file exists and verify import retention never touches it.
    const manualRes = await srv.request('POST', '/api/backup/run');
    assert.equal(manualRes.status, 200);
    const dailyFile = path.join(backupDir, '20260101-000000-000-daily.sqlite');
    fs.copyFileSync(manualRes.body.file, dailyFile);
    markAsDaily(dailyFile);

    const expectedState = fails ? 'failed' : 'done';
    for (let i = 0; i < 7; i += 1) {
      const { status } = await runImportViaHttp(srv, file);
      assert.equal(status.state, expectedState, JSON.stringify(status));
      if (fails) assert.equal(status.error, 'import_conflict');
      // Guarantee distinct timestamped snapshot names across rapid imports.
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    assert.equal(fs.readdirSync(backupDir).filter((name) => name.endsWith('-import.sqlite')).length, 5);
    assert.ok(fs.existsSync(dailyFile));
  });
}
