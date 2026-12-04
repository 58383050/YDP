import { importTables } from './tables.js';
import { withTransaction } from '../db.js';
import { protectCompletedSimilarity } from './similarity-dependents.js';

export function insertImportRow(db, table, row) {
  const fields = Object.keys(row);
  return db.prepare(
    `INSERT INTO "${table}" (${fields.map(field => `"${field.replaceAll('"', '""')}"`).join(', ')})
     VALUES (${fields.map(() => '?').join(', ')})`,
  ).run(...Object.values(row)).lastInsertRowid;
}

function lookup(db, table, key, row) {
  return db.prepare(`SELECT * FROM "${table}" WHERE ${key.map(field => `"${field}" IS ?`).join(' AND ')}`)
    .get(...key.map(field => row[field] ?? null));
}

function remap(maps, target, id) {
  if (id == null) return id;
  if (!maps[target].has(id)) throw new Error(`Missing ${target} reference ${id}`);
  return maps[target].get(id);
}

function locateRecordError(error, table, key) {
  if (!Number.isInteger(error.errcode) || (error.errcode & 0xff) === 19) {
    error.badRecord = { table, key };
  }
  return error;
}

function mergeRows(db, rows) {
  const similarity = protectCompletedSimilarity(db);
  const maps = Object.fromEntries([...Object.keys(importTables), 'crawl_batch'].map(name => [name, new Map()]));
  const insertedArtists = [];
  const counts = {};
  for (const [table, spec] of Object.entries(importTables)) {
    const count = { added: 0, merged: 0 };
    const matchRow = spec.matchRows?.(db, rows, maps);
    for (const source of rows[table] ?? []) {
      const { id, ...fields } = source;
      try {
        for (const [field, target] of Object.entries(spec.refs ?? {})) {
          if (Object.hasOwn(fields, field)) fields[field] = remap(maps, target, fields[field]);
        }
        const data = spec.transform?.(db, fields, (target, key) => remap(maps, target, key)) ?? fields;
        // A superseded row passes the same reference checks as a written one; only its write is dropped.
        if (similarity.shouldSkip(table, source)) {
          if (id != null) maps[table].set(id, null);
          continue;
        }
        const keyRow = spec.key?.includes('id') ? source : data;
        const locatedId = spec.locate?.(db, rows, id) ?? matchRow?.(id, data);
        const existing = spec.key && (spec.matchWhen?.(data) ?? true) && lookup(db, table, spec.key, keyRow);
        const matched = locatedId != null || Boolean(existing);
        const row = matched ? existing : spec.prepare?.(db, data) ?? data;
        const newId = matched ? locatedId ?? existing.id : insertImportRow(db, table, spec.insertRow?.(row) ?? row);
        if (table === 'similarity_round' && matched) similarity.rememberMatch(source, newId);
        if (existing) spec.merge?.(db, existing, data);
        if (id != null) maps[table].set(id, newId);
        if (table === 'crawl_round') maps.crawl_batch.set(source.batch_id, row.batch_id);
        if (table === 'artist' && !matched) insertedArtists.push(source);
        count[matched ? 'merged' : 'added'] += 1;
      } catch (error) {
        throw locateRecordError(error, table, id ?? spec.key?.map(field => source[field]).join('/'));
      }
    }
    if (count.added || count.merged) counts[table] = count;
  }
  for (const artist of insertedArtists) {
    try {
      const names = Object.fromEntries(Object.entries(JSON.parse(artist.source_names))
        .map(([source, id]) => [source, remap(maps, 'artist_name', id)]));
      db.prepare('UPDATE artist SET source_names = ? WHERE id = ?')
        .run(JSON.stringify(names), maps.artist.get(artist.id));
    } catch (error) {
      throw locateRecordError(error, 'artist', artist.id);
    }
  }
  return counts;
}

export function mergeImport(db, rows) {
  return withTransaction(db, () => mergeRows(db, rows));
}
