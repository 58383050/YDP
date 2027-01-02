import { projectHistory, tileBytes, digest } from './matrix-view.js';
import { createStatements } from '../db/statements.js';
import { clusterKey } from './cluster.js';
import { normalizePair } from './pairing.js';

const origins = [null, 'new', 'reused', 'admission'];
const cells = tileBytes * 4;
const pages = 'SELECT ordinal,work_id AS workId,page_key AS pageKey FROM similarity_page WHERE artist_id=?';

function address(a, b) {
  const high = Math.max(a, b);
  return high * (high - 1) / 2 + Math.min(a, b);
}

function origin(bits, index) {
  return origins[(bits[index >> 2] >> (2 * (index & 3))) & 3];
}

// Only archival reads need timestamps and rounds. Store signed deltas, not
// another pair index. One record per set cell, in write order inside a block.
function append(data, value) {
  let n = value < 0 ? -2 * value - 1 : 2 * value;
  while (n >= 128) {
    data.push(128 + n % 128);
    n = Math.floor(n / 128);
  }
  data.push(n);
}

function* records({ block, history, bits }, byOrdinal) {
  let pos = 0, time = 0, round = 0;
  function read() {
    let value = 0;
    for (let scale = 1; pos < history.length && scale <= 2 ** 49; scale *= 128) {
      const byte = history[pos++];
      value += (byte & 127) * scale;
      if (byte < 128) return value % 2 ? -(value + 1) / 2 : value / 2;
    }
    throw Error('invalid similarity history');
  }
  while (pos < history.length) {
    const index = read();
    time += read();
    round += read();
    const cell = block * cells + index;
    const high = Math.floor((1 + Math.sqrt(1 + 8 * cell)) / 2);
    const low = cell - high * (high - 1) / 2;
    const a = byOrdinal[low], b = byOrdinal[high];
    const { leftPage, rightPage } = normalizePair({
      ...a, peerWorkId: b.workId, peerPageKey: b.pageKey,
    });
    yield {
      round_id: round ? round - 1 : null, work_id: leftPage.workId, page_key: leftPage.pageKey,
      peer_work_id: rightPage.workId, peer_page_key: rightPage.pageKey,
      pair_result: 'no_match', pair_state: 'completed', pair_origin: origin(bits, index),
      reason: null, created_at: time,
    };
  }
}

export const matrixTables = Object.freeze(['similarity_page', 'similarity_tile', 'similarity_conversion']);

export function countDensePairs(db) {
  const weights = new Uint8Array(256);
  for (let i = 1; i < weights.length; i++) weights[i] = weights[i >> 2] + Number((i & 3) !== 0);
  let count = 0;
  for (const { bits, digest: expected } of db.prepare('SELECT bits,digest FROM similarity_tile').iterate()) {
    if (digest(bits) !== expected) throw Error('Damaged similarity tile');
    for (const byte of bits) count += weights[byte];
  }
  return count;
}

export function* importedPairs(rows) {
  yield* rows.similarity_pair ?? [];
  const artists = new Map();
  for (const page of rows.similarity_page ?? []) {
    if (!artists.has(page.artist_id)) artists.set(page.artist_id, []);
    artists.get(page.artist_id)[page.ordinal] = { workId: page.work_id, pageKey: page.page_key };
  }
  for (const tile of rows.similarity_tile ?? []) {
    for (const row of records(tile, artists.get(tile.artist_id))) {
      yield { artist_id:tile.artist_id, ...row };
    }
  }
}

export function* denseRows(db, artistId) {
  const artists = artistId == null
    ? db.prepare('SELECT DISTINCT artist_id FROM similarity_page ORDER BY artist_id').all()
    : [{ artist_id: artistId }];
  for (const { artist_id } of artists) {
    const byOrdinal = db.prepare(pages + ' ORDER BY ordinal').all(artist_id);
    const next = db.prepare('SELECT * FROM similarity_tile WHERE artist_id=? AND block>? ORDER BY block LIMIT 1');
    let cursor = -1;
    for (;;) {
      const tile = next.get(artist_id, cursor);
      if (!tile) break;
      cursor = tile.block;
      for (const row of records(tile, byOrdinal)) yield { artist_id, ...row };
    }
  }
}

// Transaction-local dictionaries and dirty tiles never outlive commit/rollback.
export function createMatrix(db) {
  const { one, all, run } = createStatements(db);
  function batch() {
    const ids = new Map(), dirty = new Map();
    function locations(page) {
      const key = clusterKey(page);
      if (!ids.has(key)) {
        const rows = all(`SELECT artist_id,ordinal FROM similarity_page
          WHERE work_id=? AND ifnull(page_key,'')=?`, page.workId, page.pageKey ?? '');
        ids.set(key, new Map(rows.map(r => [r.artist_id, r.ordinal])));
      }
      return ids.get(key);
    }

    function assign(artist, page) {
      const map = locations(page);
      if (!map.has(artist)) {
        const row = one(`INSERT INTO similarity_page(artist_id,ordinal,work_id,page_key)
          VALUES(?,(SELECT ifnull(max(ordinal),-1)+1 FROM similarity_page WHERE artist_id=?),?,?)
          RETURNING ordinal`, artist, artist, page.workId, page.pageKey);
        map.set(artist, row.ordinal);
      }
      return map.get(artist);
    }

    function get({ leftPage, rightPage }, onlyArtist) {
      const left = locations(leftPage);
      for (const [artist, a] of left) {
        if (onlyArtist != null && artist !== onlyArtist) continue;
        const b = locations(rightPage).get(artist);
        if (b == null || a === b) continue;
        const cell = address(a, b), block = Math.floor(cell / cells);
        const tile = dirty.get(`${artist}/${block}`) ??
          one('SELECT bits FROM similarity_tile WHERE artist_id=? AND block=?', artist, block);
        const value = tile && origin(tile.bits, cell % cells);
        if (value) return value;
      }
      return null;
    }

    function add(artist, pair, source, round, time) {
      const cell = address(assign(artist, pair.leftPage), assign(artist, pair.rightPage));
      const block = Math.floor(cell / cells), index = cell % cells;
      const key = `${artist}/${block}`;
      if (!dirty.has(key)) {
        const old = one(`SELECT bits,last_time,last_round FROM similarity_tile
          WHERE artist_id=? AND block=?`, artist, block);
        dirty.set(key, { artist, block, data: [], bits: new Uint8Array(tileBytes), last_time: 0, last_round: 0, ...old });
      }
      const tile = dirty.get(key);
      const code = origins.indexOf(source);
      if (code < 1 || origin(tile.bits, index)) throw Error('invalid similarity cell');
      tile.bits[index >> 2] |= code << (2 * (index & 3));
      const next = round == null ? 0 : round + 1;
      append(tile.data, index);
      append(tile.data, time - tile.last_time);
      append(tile.data, next - tile.last_round);
      tile.last_time = time;
      tile.last_round = next;
    }

    function flush() {
      for (const t of dirty.values()) {
        run(`INSERT INTO similarity_tile VALUES(?,?,?,?,?,?,?)
          ON CONFLICT(artist_id,block) DO UPDATE SET digest=excluded.digest,bits=excluded.bits,
          history=CAST(similarity_tile.history || excluded.history AS BLOB),
          last_time=excluded.last_time,last_round=excluded.last_round`,
        t.artist, t.block, digest(t.bits), t.bits, Uint8Array.from(t.data), t.last_time, t.last_round);
      }
      dirty.clear();
    }
    return { get, add, flush };
  }

  return { batch, snapshot: artistId => projectHistory(db, artistId, pages) };
}

// One migration slice runs in the schema transaction. Remaining slices reuse
// the foreground-aware single writer. A crash commits either both sides and
// the cursor, or none of them. Rows above the saved ceiling are never swept.
// 问题：migrateMatrix 单次硬上限 128 行导致预算充足时仍频繁重复 flush（SHA-256 + ON CONFLICT）；提至 512 行仍由 budgetMs 控时。
const MIGRATE_SLICE_LIMIT = 512;

export function migrateMatrix(db, budgetMs = Infinity) {
  const deadline = performance.now() + budgetMs;
  const state = db.prepare('SELECT cursor,ceiling FROM similarity_conversion').get();
  if (!state) return false;
  const rows = db.prepare(`SELECT rowid,* FROM similarity_pair
    WHERE rowid>? AND rowid<=? ORDER BY rowid LIMIT ${MIGRATE_SLICE_LIMIT}`).all(state.cursor, state.ceiling);
  const writer = createMatrix(db).batch();
  const remove = db.prepare('DELETE FROM similarity_pair WHERE rowid=?');
  let cursor = state.cursor;
  for (const r of rows) {
    // Always consume at least one row. Sparse rows advance the cursor too.
    if (cursor !== state.cursor && performance.now() >= deadline) break;
    cursor = r.rowid;
    if (!isDense(r.pair_state, r.pair_result, r.reason)) continue;
    const pair = normalizePair({ workId:r.work_id, pageKey:r.page_key,
      peerWorkId:r.peer_work_id, peerPageKey:r.peer_page_key });
    writer.add(r.artist_id, pair, r.pair_origin, r.round_id, r.created_at);
    remove.run(r.rowid);
  }
  writer.flush();
  const more = cursor < state.ceiling && (rows.length === MIGRATE_SLICE_LIMIT || cursor < rows.at(-1)?.rowid);
  if (more) db.prepare('UPDATE similarity_conversion SET cursor=?').run(cursor);
  else db.exec('DELETE FROM similarity_conversion');
  return more;
}

export function isDense(state, result, reason) {
  return state === 'completed' && result === 'no_match' && reason == null;
}
