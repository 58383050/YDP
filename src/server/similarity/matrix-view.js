import { createHash, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { clusterKey } from './cluster.js';

const matrix = createRequire(import.meta.url)('./native/matrix.node');
export const tileBytes = 1024;
export const digest = bits => createHash('sha256').update(bits).digest('hex');

function mapFile(path, length) {
  const name = Buffer.from(path + '\0', 'utf16le');
  return new Uint8Array(matrix(length, new Uint16Array(name.buffer, name.byteOffset, name.length / 2)));
}

// WAL is the commit boundary. An immutable projection can be reused across
// processes only if every extent agrees with the reader's pinned snapshot.
function mappedBits(db, artistId, directory) {
  const file = db.location();
  const path = file && `${file}.similarity-${artistId}.mmap`;
  const length = directory.length * tileBytes;
  if (path && existsSync(path)) {
    try {
      const view = mapFile(path, length);
      if (directory.every((row, i) =>
        digest(view.subarray(i * tileBytes, (i + 1) * tileBytes)) === row.digest)) return view;
    } catch (err) {
      if (!(err instanceof TypeError)) throw err;
    }
  }
  const bits = new Uint8Array(matrix(length));
  let offset = 0;
  const rows = db.prepare('SELECT bits FROM similarity_tile WHERE artist_id=? ORDER BY block');
  for (const row of rows.iterate(artistId)) {
    if (digest(row.bits) !== directory[offset / tileBytes].digest) throw Error('Damaged similarity tile');
    bits.set(row.bits, offset);
    offset += tileBytes;
  }
  if (path) {
    const temp = `${path}.${randomUUID()}.tmp`;
    try {
      writeFileSync(temp, bits, { flag:'wx' });
      renameSync(temp, path);
    } catch (error) {
      if (existsSync(temp)) unlinkSync(temp);
      // A read-only library or a full cache volume must not lose the WAL snapshot.
      if (!['EPERM','EACCES','EBUSY','EROFS','ENOSPC'].includes(error.code)) throw error;
    }
  }
  return bits;
}

export function projectHistory(db, artistId, pages) {
  const own = !db.isTransaction;
  if (own) db.exec('BEGIN');
  try {
    const directory = db.prepare('SELECT block,digest FROM similarity_tile WHERE artist_id=? ORDER BY block')
      .all(artistId);
    if (!directory.length) return null;
    const ids = new Map(db.prepare(pages).all(artistId).map(p => [clusterKey(p), p.ordinal]));
    const blocks = Float64Array.from(directory, row => row.block);
    const bits = mappedBits(db, artistId, directory);
    const ordinals = list => Uint32Array.from(list, page => ids.get(clusterKey(page)) ?? -1);
    return {
      project: (left, right) => matrix(blocks, bits, ordinals(left), ordinals(right)),
    };
  } finally {
    if (own) db.exec('ROLLBACK');
  }
}
