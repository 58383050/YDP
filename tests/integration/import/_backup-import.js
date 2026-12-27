import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createBackup } from '../../../src/server/backup/create.js';
import { checkBackup } from '../../../src/server/backup/check.js';
import { createImportWiring } from '../../../src/server/wiring/import-domain.js';
import { startServer } from '../../helpers/server-contract.mjs';

export async function backupDirOf(ctx) {
  const res = await ctx.request('GET', '/api/library/status');
  assert.equal(res.status, 200, res.text);
  return res.body.status.backupDir;
}

export async function waitImportSettled(ctx, { timeoutMs = 10000 } = {}) {
  const deadline = Date.now() + timeoutMs;
  let status;
  do {
    const res = await ctx.request('GET', '/api/import/status');
    assert.equal(res.status, 200, res.text);
    status = res.body;
    if (!['queued', 'running'].includes(status.state)) return status;
    await new Promise((resolve) => setTimeout(resolve, 15));
  } while (Date.now() < deadline);
  throw new Error(`import did not settle in ${timeoutMs}ms, last=${JSON.stringify(status)}`);
}

export async function runImportViaHttp(ctx, file, opts = {}) {
  const prep = await ctx.request('POST', '/api/import/prepare', { file });
  assert.equal(prep.status, 200, prep.text);
  const { requestId, preview } = prep.body;
  const conf = await ctx.request('POST', '/api/import/confirm', { requestId });
  assert.equal(conf.status, 200, conf.text);
  const status = await waitImportSettled(ctx, opts);
  return { requestId, preview, status };
}

// Create a production backup file from a seeded source SQLite DB via a real server process.
export async function exportDbToBackup(t, sourceDb, { targetDir = null, mutateBackup = null } = {}) {
  const outDir = targetDir ?? fs.mkdtempSync(path.join(os.tmpdir(), 'r275-import-src-'));
  if (!targetDir) {
    t.after(() => fs.rmSync(outDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }));
  }
  const srcCtx = await startServer(null, {
    prefix: 'r275-export-',
    prepare({ dbFile }) {
      sourceDb.exec('PRAGMA wal_checkpoint(TRUNCATE)');
      fs.copyFileSync(sourceDb.location(), dbFile);
    },
  });
  try {
    const res = await srcCtx.request('POST', '/api/backup/run');
    assert.equal(res.status, 200, res.text);
    const dest = path.join(outDir, `src-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.sqlite`);
    fs.copyFileSync(res.body.file, dest);
    if (mutateBackup) {
      const copy = new DatabaseSync(dest);
      try {
        mutateBackup(copy);
      } finally {
        copy.close();
      }
    }
    return dest;
  } finally {
    await srcCtx.stop();
    await srcCtx.cleanup();
  }
}

// Export a production backup of `source` and import it into a running server backed by `target` (in-place sync via SQLite).
export function admitWork(db, { source, sourcePid, resolution = null, now = 1 }) {
  const existing = db.prepare('SELECT work_id FROM work_source WHERE source = ? AND source_pid = ?').get(source, sourcePid);
  const workId = existing
    ? existing.work_id
    : Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
  if (!existing) {
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, ?, ?, 'available')")
      .run(workId, source, sourcePid);
  }
  const versionId = Number(db.prepare(
    'INSERT INTO work_version (work_id, source, source_pid, resolution, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(workId, source, sourcePid, resolution, now).lastInsertRowid);
  return { workId, versionIds: [versionId] };
}

export async function savedBackup(t, source, target, { mutateBackup = null } = {}) {
  const backupDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-import-route-'));
  t.after(() => fs.rmSync(backupDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }));
  const { file } = createBackup({ db: source, backupDir, kind: 'manual' });
  if (mutateBackup) {
    const copy = new DatabaseSync(file);
    try {
      mutateBackup(copy);
    } finally {
      copy.close();
    }
  }
  assert.equal(checkBackup({ file }).ok, true);
  const domain = createImportWiring({
    db: target,
    dataDir: backupDir,
    pathConfig: { status: () => ({ backupDir }) },
    clock: Date.now,
    isBusy: () => false,
    resume: () => {},
    onImported: () => {},
  });
  t.after(domain.shutdown);
  const route = (name) => domain.routes.find((entry) => entry.path.endsWith('/' + name)).handler;
  return {
    file,
    async importFile() {
      const prepared = route('prepare')({ body: { file } });
      route('confirm')({ body: { requestId: prepared.requestId } });
      const deadline = Date.now() + 5000;
      let status;
      do {
        await new Promise((resolve) => setTimeout(resolve, 10));
        status = route('status')();
      } while (['queued', 'running'].includes(status.state) && Date.now() < deadline);
      return { preview: prepared.preview, status };
    },
  };
}
