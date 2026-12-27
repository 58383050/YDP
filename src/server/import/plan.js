import { matrixTables } from '../similarity/matrix.js';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { badRequest } from '../errors.js';
import { latestSchemaVersion, migrate } from '../db.js';
import { checkBackup, withUpgradedBackupCopy } from '../backup/check.js';
import { hashManagedData, storageTables, selectManagedRows } from '../backup/format.js';
import { insertImportRow, mergeImport } from './merge.js';
import { importTables } from './tables.js';

function managedRows(db) {
  return Object.fromEntries(storageTables.map(table => [table, selectManagedRows(db, table)]));
}

function loadSource(file, schemaVersion) {
  if (schemaVersion < latestSchemaVersion()) return withUpgradedBackupCopy(file, fs, managedRows);
  const source = new DatabaseSync(file, { readOnly: true });
  try {
    source.exec('BEGIN');
    return managedRows(source);
  } finally {
    source.close();
  }
}

function previewAgainstCopy(db, rows) {
  const copy = new DatabaseSync(':memory:');
  try {
    migrate(copy);
    copy.exec('PRAGMA foreign_keys=OFF; BEGIN');
    db.exec('BEGIN');
    let previewHash;
    try {
      previewHash = hashManagedData(managedRows(db));
      for (const table of [...Object.keys(importTables), ...matrixTables]) {
        for (const row of db.prepare(`SELECT * FROM "${table}"`).all()) insertImportRow(copy, table, row);
      }
    } finally {
      db.exec('ROLLBACK');
    }
    copy.exec('COMMIT; PRAGMA foreign_keys=ON');
    try {
      return { previewHash, counts: mergeImport(copy, rows), conflicts: [] };
    } catch (error) {
      if (!error.badRecord) throw error;
      return {
        previewHash,
        counts: {},
        conflicts: [{ ...error.badRecord, reason: error.message }],
      };
    }
  } finally {
    copy.close();
  }
}

export function planImport({ db, file }) {
  const check = checkBackup({ file });
  if (!check.ok) {
    const incompatible = check.problems.some(problem =>
      ['schema_version_too_new', 'migration_incompatible', 'format_version_unsupported'].includes(problem.code));
    throw badRequest(incompatible ? 'import_incompatible' : 'import_invalid');
  }
  const rows = loadSource(file, check.schemaVersion);
  const preview = {
    ...previewAgainstCopy(db, rows),
    skipped: { library_config: rows.library_config.length },
  };
  return { rows, preview };
}
