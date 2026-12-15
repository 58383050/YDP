import { withTransaction } from '../db.js';
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { parseHomepageUrl } from '../platform/profile.js';
import { recordUrlsOf } from '../platform/artist-record-links.js';
import { outcomeFromResponse } from '../platform/failure.js';

const normalize = name => name.normalize('NFKC').trim().toLowerCase().replace(/ +/g, '_');
const freshnessCutoff = () => Date.now() - 86400000;
const RETIRE_BATCH = 500;

async function retireGenerations(db, site, generation, signal) {
  for (const table of ['artist_profile_key', 'artist_profile']) {
    const remove = db.prepare(`DELETE FROM ${table} WHERE rowid IN (
      SELECT rowid FROM ${table} WHERE site=? AND generation<? LIMIT ?)`);
    while (!signal?.aborted && remove.run(site, generation, RETIRE_BATCH).changes === RETIRE_BATCH) await yieldTurn();
    if (signal?.aborted) return;
  }
}

function keysOf(row) {
  const aliases = Array.isArray(row.other_names) ? row.other_names : String(row.other_names ?? '').split(/[,\n]/);
  const keys = [row.name, ...aliases].filter(name => typeof name === 'string' && name.trim())
    .map(name => ['name', normalize(name), name]);
  for (const entry of Array.isArray(row.urls) ? row.urls : recordUrlsOf(row.urls ?? row.url_string)) {
    const [url] = recordUrlsOf([entry]);
    if (!url) continue;
    const account = entry.is_active !== false && parseHomepageUrl(url, 'https://www.pixiv.net');
    const key = account ? account.platform + ':' + account.stableUid : null;
    keys.push(['url', key, url]);
  }
  return keys;
}

function openIndex(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS artist_profile_sync (
    site TEXT PRIMARY KEY, generation INTEGER, cursor TEXT, refreshed INTEGER);
    CREATE TABLE IF NOT EXISTS artist_profile (
      site TEXT, generation INTEGER, uid TEXT, name TEXT, PRIMARY KEY(site,generation,uid));
    CREATE TABLE IF NOT EXISTS artist_profile_key (
      site TEXT, generation INTEGER, uid TEXT, kind TEXT, lookup TEXT, raw TEXT,
      PRIMARY KEY(site,generation,uid,kind,raw));
    CREATE INDEX IF NOT EXISTS profile_lookup ON artist_profile_key(kind,lookup,site,generation,uid);`);
  const state = db.prepare('SELECT * FROM artist_profile_sync WHERE site=?');
  const profile = db.prepare('INSERT OR IGNORE INTO artist_profile VALUES (?,?,?,?)');
  const insert = db.prepare('INSERT OR IGNORE INTO artist_profile_key VALUES (?,?,?,?,?,?)');
  const find = db.prepare(`SELECT DISTINCT p.site,p.uid,p.name FROM artist_profile_key k
    JOIN artist_profile_sync s USING(site,generation) JOIN artist_profile p USING(site,generation,uid)
    WHERE k.kind=? AND k.lookup=? AND s.refreshed>=?`);
  const links = db.prepare(`SELECT lookup,raw FROM artist_profile_key JOIN artist_profile_sync USING(site,generation)
    WHERE site=? AND uid=? AND kind='url' AND refreshed>=?`);
  return {
    reader(since = 0) {
      return {
        byName: name => find.all('name', normalize(name), since),
        byAccount: key => find.all('url', key, since),
        links: row => links.all(row.site, row.uid, since),
      };
    },
    async refresh(site, request, pages, signal) {
      const previous = state.get(site);
      if (previous?.refreshed >= freshnessCutoff()) {
        if (pages === Infinity) await retireGenerations(db, site, previous.generation, signal);
        return;
      }
      if (previous?.generation && pages !== Infinity) return 'continue';
      const generation = previous?.generation ?? 0;
      let cursor = previous?.cursor ?? '1';
      const limit = site === 'Y' ? 25 : 200;
      for (let count = 0; count < pages; count++) {
        if (signal?.aborted) return;
        const endpoint = site === 'Y' ? '/artist.json?' : '/artists.json?only=id,name,other_names,urls&search[is_deleted]=false&';
        let rows;
        try {
          const response = await request(site, endpoint + 'limit=' + limit + '&page=' + cursor);
          if (signal?.aborted) return;
          if (outcomeFromResponse({ headers: {}, ...response }) !== 'ok') return;
          rows = JSON.parse(response.body);
        } catch { return; }
        if (!Array.isArray(rows) || rows.some(row => !/^[1-9]\d*$/.test(row?.id) || typeof row.name !== 'string' || !row.name.trim())) return;
        const done = rows.length < limit;
        const next = site === 'Y' ? String(Number(cursor) + 1) : 'b' + Math.min(...rows.map(row => Number(row.id)));
        if (!done && (next === cursor || (cursor.startsWith('b') && Number(next.slice(1)) >= Number(cursor.slice(1))))) return;
        const added = withTransaction(db, () => {
          let fresh = 0;
          for (const row of rows) {
            const id = [site, generation + 1, String(row.alias_id || row.id)];
            if (row.is_deleted) continue;
            if (!row.alias_id) fresh += profile.run(...id, row.name).changes;
            for (const key of keysOf(row)) fresh += insert.run(...id, ...key).changes;
          }
          if (!done && !fresh) return false;
          db.prepare('INSERT OR REPLACE INTO artist_profile_sync VALUES (?,?,?,?)')
            .run(site, generation + Number(done), done ? null : next, done ? Date.now() : 0);
          return true;
        });
        if (done) {
          if (generation) await retireGenerations(db, site, generation + 1, signal);
          return 'ready';
        }
        if (!added) return;
        cursor = next;
        await yieldTurn();
      }
      return 'continue';
    },
  };
}

export function createProfileCache(db) {
  let index;
  let running;
  let remaining = [];
  return async function load(request, pages, onReady, { signal, currentOnly } = {}) {
    index ??= openIndex(db);
    const reader = index.reader(currentOnly ? freshnessCutoff() : 0);
    if (running) {
      if (pages !== Infinity) return reader;
      await running;
      if (remaining.length) return load(request, pages, onReady, { signal, currentOnly });
      await onReady?.();
      return reader;
    }
    const sites = onReady ? remaining : ['Y', 'D'];
    running = Promise.all(sites.map(async site => {
      const result = await index.refresh(site, request, pages, signal);
      if (result === 'ready') await onReady?.();
      if (result === 'continue') return site;
    })).then(results => { remaining = results.filter(Boolean); })
      .finally(() => { running = null; });
    await running;
    return reader;
  };
}
