// B07 M1 seq 766 (GM-154): 导入前安全快照保留最近 5 份，与日常备份保留策略分开。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { pruneBackups } from '../../../src/server/backup/retention.js';
import { listBackups } from '../../../src/server/backup/list.js';

test('766 连续 7 次 import 快照仅保留最新 5 份，且不与 daily 保留策略混合', (t) => {
  const { backupDir, dataDir, db } = createBackupEnv(t);
  seedManagedData(db);

  const imports = [];
  for (let i = 0; i < 7; i += 1) {
    imports.push(createBackup({ db, backupDir, kind: 'import', now: () => 1_700_000_000_000 + i * 1000 }));
  }
  const dailies = [];
  for (let i = 0; i < 6; i += 1) {
    dailies.push(createBackup({ db, backupDir, kind: 'daily', now: () => 1_700_000_100_000 + i * 1000 }));
  }

  pruneBackups({ backupDir, dailyKeep: 7, dataDir });
  const listed = listBackups({ backupDir }).items;
  const keptImports = listed.filter((i) => i.kind === 'import');
  const keptDailies = listed.filter((i) => i.kind === 'daily');

  assert.equal(keptImports.length, 5, 'import 快照独立保留最新 5 份');
  assert.equal(fs.existsSync(imports[0].file), false);
  assert.equal(fs.existsSync(imports[1].file), false);
  for (let i = 2; i < 7; i += 1) assert.equal(fs.existsSync(imports[i].file), true);
  assert.equal(keptDailies.length, 6, 'daily 保留策略互不混用');
});
