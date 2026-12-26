// 用户主动发起的单份备份只读完整性、结构与读取兼容性检查（seq 46/64/773）。
// 绝不写入或修改当前正式数据库，也不修改备份文件本身；结构基准直接取当前迁移后的真实 schema。
import { countDensePairs } from '../similarity/matrix.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { getUserVersion, latestSchemaVersion, migrate } from '../db.js';
import { BACKUP_FORMAT_VERSION, BACKUP_META_TABLE, MANAGED_TABLES } from './format.js';

function readSchemaMap(db) {
  const names = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all()
    .map((r) => r.name);
  const map = new Map();
  for (const name of names) {
    if (name === BACKUP_META_TABLE) continue;
    const cols = new Set(db.prepare('SELECT name FROM pragma_table_xinfo(?)').all(name).map((c) => c.name));
    map.set(name, cols);
  }
  return map;
}

function authoritativeSchemaMap() {
  const mem = new DatabaseSync(':memory:');
  try {
    migrate(mem);
    return readSchemaMap(mem);
  } finally {
    mem.close();
  }
}

function compareAgainstAuthoritative(targetDb, authSchema, problems) {
  const actual = readSchemaMap(targetDb);
  for (const [tbl, reqCols] of authSchema.entries()) {
    const gotCols = actual.get(tbl);
    if (!gotCols) {
      problems.push({ code: 'missing_table', detail: tbl });
      continue;
    }
    for (const col of reqCols) {
      if (!gotCols.has(col)) {
        problems.push({ code: 'missing_column', detail: `${tbl}.${col}` });
      }
    }
  }
}

export function withUpgradedBackupCopy(file, fsOps, consume) {
  const tmpDir = fsOps.mkdtempSync(path.join(os.tmpdir(), 'r275-bkp-chk-'));
  const tmpFile = path.join(tmpDir, 'probe.sqlite');
  let probe = null;
  try {
    fsOps.copyFileSync(file, tmpFile);
    probe = new DatabaseSync(tmpFile);
    migrate(probe);
    return consume(probe);
  } finally {
    if (probe) {
      try { probe.close(); } catch { /* ignore */ }
    }
    fsOps.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export function checkBackup({ file, fsOps = fs }) {
  const problems = [];
  let formatVersion = null;
  let schemaVersion = null;
  const tables = {};

  if (typeof file !== 'string' || file === '' || !fsOps.existsSync(file)) {
    problems.push({ code: 'file_not_found', detail: String(file ?? '') });
    return { ok: false, file, formatVersion, schemaVersion, tables, problems, readOnly: true };
  }

  let db = null;
  try {
    db = new DatabaseSync(file, { readOnly: true });
  } catch (err) {
    problems.push({ code: 'sqlite_open_failed', detail: err.message });
    return { ok: false, file, formatVersion, schemaVersion, tables, problems, readOnly: true };
  }

  try {
    const ic = db.prepare('PRAGMA integrity_check').all();
    if (ic.length !== 1 || ic[0].integrity_check !== 'ok') {
      problems.push({
        code: 'integrity_failed',
        detail: ic.map((r) => r.integrity_check).join('; '),
      });
    }

    const tableNames = new Set(
      db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
        .all()
        .map((r) => r.name),
    );

    if (!tableNames.has(BACKUP_META_TABLE)) {
      problems.push({ code: 'meta_missing', detail: BACKUP_META_TABLE });
    } else {
      const metaRows = db.prepare(`SELECT key, value FROM ${BACKUP_META_TABLE}`).all();
      const meta = Object.fromEntries(metaRows.map((r) => [r.key, r.value]));
      formatVersion = meta.format_version != null ? Number(meta.format_version) : null;
      schemaVersion = meta.schema_version != null ? Number(meta.schema_version) : getUserVersion(db);
      if (formatVersion !== BACKUP_FORMAT_VERSION) {
        problems.push({
          code: 'format_version_unsupported',
          detail: `got ${formatVersion}, expected ${BACKUP_FORMAT_VERSION}`,
        });
      }
      if (!meta.kind || !meta.data_hash) {
        problems.push({ code: 'meta_incomplete', detail: 'kind or data_hash missing' });
      }
    }

    const currentMax = latestSchemaVersion();
    const userVer = getUserVersion(db);
    const effectiveVer = schemaVersion ?? userVer;
    schemaVersion = effectiveVer;
    if (!Number.isInteger(effectiveVer) || effectiveVer < 1) {
      problems.push({ code: 'schema_version_invalid', detail: String(effectiveVer) });
    } else if (effectiveVer > currentMax) {
      problems.push({
        code: 'schema_version_too_new',
        detail: `backup ${effectiveVer} > code ${currentMax}`,
      });
    } else if (userVer !== effectiveVer) {
      problems.push({
        code: 'schema_version_mismatch',
        detail: `user_version=${userVer}, meta=${effectiveVer}`,
      });
    }

    if (problems.length === 0) {
      const authSchema = authoritativeSchemaMap();
      if (effectiveVer === currentMax) {
        compareAgainstAuthoritative(db, authSchema, problems);
      } else {
        try {
          withUpgradedBackupCopy(file, fsOps, (probe) => compareAgainstAuthoritative(probe, authSchema, problems));
        } catch (err) {
          problems.push({ code: 'migration_incompatible', detail: err.message });
        }
      }
    }

    for (const tbl of MANAGED_TABLES) {
      if (!tableNames.has(tbl)) continue;
      try {
        tables[tbl] = Number(db.prepare(`SELECT COUNT(*) AS n FROM ${tbl}`).get().n);
        if (tbl === 'similarity_pair' && tableNames.has('similarity_tile')) tables[tbl] += countDensePairs(db);
      } catch (err) {
        problems.push({ code: 'table_read_failed', detail: `${tbl}: ${err.message}` });
      }
    }
  } catch (err) {
    problems.push({ code: 'check_failed', detail: err.message });
  } finally {
    try { db.close(); } catch { /* ignore */ }
  }

  return {
    ok: problems.length === 0,
    file,
    formatVersion,
    schemaVersion,
    tables,
    problems,
    readOnly: true,
  };
}
