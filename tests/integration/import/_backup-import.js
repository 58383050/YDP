import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createBackup } from '../../../src/server/backup/create.js';
import { checkBackup } from '../../../src/server/backup/check.js';
import { createImportWiring } from '../../../src/server/wiring/import-domain.js';

// A production backup of `source`, imported into `target` through the import routes.
export function savedBackup(t, source, target) {
  const backupDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-import-route-'));
  t.after(() => fs.rmSync(backupDir, { recursive: true, force: true }));
  const { file } = createBackup({ db: source, backupDir, kind: 'manual' });
  assert.equal(checkBackup({ file }).ok, true);
  const domain = createImportWiring({
    db: target, dataDir: backupDir, pathConfig: { status: () => ({ backupDir }) },
    clock: Date.now, isBusy: () => false, resume: () => {}, onImported: () => {},
  });
  t.after(domain.shutdown);
  const route = name => domain.routes.find(entry => entry.path.endsWith('/' + name)).handler;
  return {
    file,
    async importFile() {
      const prepared = route('prepare')({ body: { file } });
      route('confirm')({ body: { requestId: prepared.requestId } });
      const deadline = Date.now() + 5000;
      let status;
      do {
        await new Promise(resolve => setTimeout(resolve, 10));
        status = route('status')();
      } while (['queued', 'running'].includes(status.state) && Date.now() < deadline);
      return { preview: prepared.preview, status };
    },
  };
}
