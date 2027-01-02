// 图库域表唯一写者（方案 §3.2 纪律 1/2：每张表只被其归属模块的 repository 写）。
// 只读写 004_library.sql / 005_library_columns.sql 建立的 library 域表；
// 身份域表由 identity/repository.js 写，本文件不碰。
import { withTransaction } from '../db.js';
import { createStatements } from '../db/statements.js';
import path from 'node:path';
import { parseFileIdentity } from './naming.js';
import { createVersions, versionFacts } from '../platform/works/versions.js';
import { pageIndexOf } from '../platform/page-key.js';

export function createLibraryRepository(db) {
  const versions = createVersions(db);
  const { one, all, run } = createStatements(db);

  const repository = {
    transaction(fn) {
      return withTransaction(db, fn);
    },

    // ---- library_config（单行；578/579/580）----
    // 初始图库根由组合根从 config.js 注入一次；此后切换只经 path-config.js。
    ensureConfig(libraryRoot, backupDir) {
      run(
        `INSERT INTO library_config (id, library_root, backup_dir) VALUES (1, ?, ?)
         ON CONFLICT(id) DO NOTHING`,
        libraryRoot,
        backupDir,
      );
    },
    getConfig() {
      return one(
        `SELECT id, library_root AS libraryRoot, backup_dir AS backupDir,
                backup_dir_source AS backupDirSource, package_root AS packageRoot,
                pending_root AS pendingRoot, migration_state AS migrationState,
                backup_history AS backupHistory
           FROM library_config WHERE id = 1`,
      );
    },
    setConfig(patch) {
      const fields = [];
      const values = [];
      for (const [column, value] of Object.entries(patch)) {
        fields.push(`${column} = ?`);
        values.push(value);
      }
      run(`UPDATE library_config SET ${fields.join(', ')} WHERE id = 1`, ...values);
    },

    // ---- artist_folder（571/565/567/589/592/593/578/570）----
    upsertFolder({ artistId, relPath }) {
      run(
        `INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?)
         ON CONFLICT(artist_id) DO UPDATE SET rel_path = excluded.rel_path`,
        artistId,
        relPath,
      );
    },
    getFolder(artistId) {
      return one('SELECT artist_id, rel_path FROM artist_folder WHERE artist_id = ?', artistId) ?? null;
    },
    findFolderByRelPath(relPath) {
      return one('SELECT artist_id, rel_path FROM artist_folder WHERE rel_path = ?', relPath) ?? null;
    },
    listFolders() {
      return all('SELECT artist_id, rel_path FROM artist_folder ORDER BY artist_id');
    },
    setFolderRelPath(artistId, relPath) {
      run('UPDATE artist_folder SET rel_path = ? WHERE artist_id = ?', relPath, artistId);
    },
    deleteFolder(artistId) {
      run('DELETE FROM artist_folder WHERE artist_id = ?', artistId);
    },

    // ---- local_file（569/572/573/585/586/587/588/593）----
    upsertFile({ artistId, relPath, present = 1, owned = 0, contentKey = null, versionId = null, stamp = null }) {
      run(
        `INSERT INTO local_file (artist_id, rel_path, present, owned, content_key, version_id, scan_stamp)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(artist_id, rel_path) DO UPDATE SET
           present = excluded.present, owned = excluded.owned,
           content_key = COALESCE(excluded.content_key, local_file.content_key),
           version_id = excluded.version_id, scan_stamp = excluded.scan_stamp`,
        artistId,
        relPath,
        present,
        owned,
        contentKey,
        versionId,
        stamp,
      );
    },
    rememberStamps(rows) {
      withTransaction(db, () => {
        for (const { id, contentKey, stamp } of rows) {
          run('UPDATE local_file SET scan_stamp = ? WHERE id = ? AND content_key = ? AND scan_stamp IS NULL',
            stamp, id, contentKey);
        }
      });
    },
    getFile(artistId, relPath) {
      return (
        one(
          `SELECT id, artist_id, rel_path, present, owned, content_key AS contentKey,
                  version_id AS versionId, scan_stamp AS stamp
             FROM local_file WHERE artist_id = ? AND rel_path = ?`,
          artistId,
          relPath,
        ) ?? null
      );
    },
    listFiles(artistId) {
      return all(
        `SELECT id, artist_id, rel_path, present, owned, content_key AS contentKey,
                version_id AS versionId
           FROM local_file WHERE artist_id = ? ORDER BY id`,
        artistId,
      );
    },
    // A closed statement per page keeps filesystem waits outside SQLite read snapshots.
    *scanFiles() {
      const ceiling = one('SELECT max(id) AS id FROM local_file').id;
      let cursor = 0;
      while (cursor < ceiling) {
        const rows = all(
          `SELECT id, artist_id, rel_path, present, content_key AS contentKey
             FROM local_file WHERE id > ? AND id <= ? ORDER BY id LIMIT 128`,
          cursor, ceiling,
        );
        if (!rows.length) break;
        yield* rows;
        cursor = rows.at(-1).id;
      }
    },
    async sampleFiles(artistId, yieldBackground) {
      // Use the (artist_id, rel_path) index, then restore the original sample order once.
      const ceiling = one('SELECT max(id) AS id FROM local_file').id;
      const files = [];
      let after = '';
      for (;;) {
        const rows = all(
          `SELECT id, rel_path, present, content_key AS contentKey FROM local_file
            WHERE artist_id=? AND rel_path>? AND id<=?
            ORDER BY rel_path LIMIT 128`,
          artistId, after, ceiling,
        );
        files.push(...rows);
        if (rows.length < 128) return files.sort((a, b) => a.id - b.id);
        after = rows.at(-1).rel_path;
        await yieldBackground();
      }
    },
    listAllFiles() {
      return all(
        `SELECT id, artist_id, rel_path, present, owned, content_key AS contentKey,
                version_id AS versionId
           FROM local_file ORDER BY id`,
      );
    },
    versionIdentity(versionId) {
      const version = versions.getVersion(versionId);
      if (!version) return null;
      const { source, sourcePid, pageKey } = versionFacts(version);
      return { source, sourcePid, pageIndex: pageIndexOf(pageKey) };
    },
    artistIdsForWork({ source, id }) {
      const rows = db.prepare(
        'SELECT artist_id, rel_path FROM local_file WHERE present = 1 AND instr(rel_path, ?) > 0',
      ).iterate(id);
      const artists = new Set();
      for (const row of rows) {
        const file = parseFileIdentity(path.basename(row.rel_path));
        if (file?.source === source && file.sourcePid === id) artists.add(row.artist_id);
      }
      return artists;
    },
    setFilePresent(id, present) {
      run('UPDATE local_file SET present = ? WHERE id = ?', present ? 1 : 0, id);
    },
    setFileRelPath(id, relPath) {
      run('UPDATE local_file SET rel_path = ? WHERE id = ?', relPath, id);
    },
    transferFile(id, artistId, relPath) {
      run('UPDATE local_file SET artist_id = ?, rel_path = ? WHERE id = ?', artistId, relPath, id);
    },
    deleteFilesForArtist(artistId) {
      run('DELETE FROM local_file WHERE artist_id = ?', artistId);
    },

    // ---- 供「配置与画师数据完整」快照断言（578(2)(3)）----
    countFolders() {
      return one('SELECT COUNT(*) AS n FROM artist_folder').n;
    },
    countFiles() {
      return one('SELECT COUNT(*) AS n FROM local_file').n;
    },
  };

  return repository;
}
