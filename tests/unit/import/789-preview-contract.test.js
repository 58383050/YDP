import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import * as backupRoutes from '../../../src/server/backup/routes.js';
import { MANAGED_TABLES } from '../../../src/server/backup/format.js';
import { importTables } from '../../../src/server/import/tables.js';

test('backup HTTP routes do not export cross-domain target resolution', () => {
  assert.deepEqual(Object.keys(backupRoutes), ['createBackupRoutes']);
});

test('the fixed backup table set has one import mapping per table except machine settings', () => {
  assert.deepEqual(Object.keys(importTables).sort(), MANAGED_TABLES.filter(table => table !== 'library_config').sort());
  const planner = readFileSync(new URL('../../../src/server/import/plan.js', import.meta.url), 'utf8');
  assert.doesNotMatch(planner, /import_table_unhandled/);
});
