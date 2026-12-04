// 只读扫描备份目录并按 _backup_meta 列出备份文件（seq 64：不运行全库 integrity_check）。
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { BACKUP_FORMAT_VERSION, BACKUP_META_TABLE, isLogicalBackupKind } from './format.js';

function inferKindFromName(name) {
  const m = /^.+-(daily|manual|import|restore|migration)(?:-\d+)?\.sqlite$/.exec(name);
  return m ? m[1] : 'manual';
}

function readMeta(file) {
  let db = null;
  try {
    db = new DatabaseSync(file, { readOnly: true });
    const rows = db.prepare(`SELECT key, value FROM ${BACKUP_META_TABLE}`).all();
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    return {
      formatVersion: map.format_version != null ? Number(map.format_version) : null,
      kind: map.kind ?? null,
      createdAt: map.created_at != null ? Number(map.created_at) : null,
      schemaVersion: map.schema_version != null ? Number(map.schema_version) : null,
      dataHash: map.data_hash ?? null,
    };
  } catch {
    return null;
  } finally {
    if (db) {
      try { db.close(); } catch { /* ignore */ }
    }
  }
}

export function listBackups({ backupDir, fsOps = fs }) {
  if (typeof backupDir !== 'string' || backupDir.trim() === '') {
    throw Object.assign(new Error('backup_dir_unavailable'), { status: 400, code: 'backup_dir_unavailable' });
  }
  const resolvedDir = path.resolve(backupDir);
  let entries;
  try {
    entries = fsOps.readdirSync(resolvedDir, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return { dir: resolvedDir, items: [] };
    throw Object.assign(new Error('backup_dir_unavailable'), { status: 400, code: 'backup_dir_unavailable', cause: err });
  }

  const items = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (entry.name.startsWith('.part-')) continue;
    if (!entry.name.endsWith('.sqlite')) continue;
    const file = path.join(resolvedDir, entry.name);
    const stat = fsOps.statSync(file);
    const meta = readMeta(file);
    items.push({
      file,
      name: entry.name,
      kind: meta?.kind ?? inferKindFromName(entry.name),
      createdAt: meta?.createdAt ?? Math.round(stat.mtimeMs),
      bytes: stat.size,
      formatVersion: meta?.formatVersion ?? null,
      schemaVersion: meta?.schemaVersion ?? null,
      dataHash: meta?.dataHash ?? null,
      downloadable: meta?.formatVersion === BACKUP_FORMAT_VERSION && isLogicalBackupKind(meta.kind),
    });
  }

  items.sort((a, b) => (b.createdAt - a.createdAt) || b.name.localeCompare(a.name));
  return { dir: resolvedDir, items };
}
