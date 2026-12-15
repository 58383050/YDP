import { withTransaction } from '../db.js';
import { parseHomepageUrl } from '../platform/profile.js';
import { recordUrlsOf } from '../platform/artist-record-links.js';
import { outcomeFromResponse } from '../platform/failure.js';

const normalize = name => name.normalize('NFKC').trim().toLowerCase().replace(/ +/g, '_');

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
    WHERE k.kind=? AND k.lookup=?`);
  const links = db.prepare(`SELECT lookup,raw FROM artist_profile_key JOIN artist_profile_sync USING(site,generation)
    WHERE site=? AND uid=? AND kind='url'`);
  return {
    byName: name => find.all('name', normalize(name)),
    byAccount: key => find.all('url', key),
    links: row => links.all(row.site, row.uid),
    async refresh(site, request, pages) {
      const previous = state.get(site);
      if (previous?.refreshed > Date.now() - 86400000) return;
      if (previous?.generation && pages !== Infinity) return 'continue';
      const generation = previous?.generation ?? 0;
      let cursor = previous?.cursor ?? '1';
      const limit = site === 'Y' ? 25 : 200;
      for (let count = 0; count < pages; count++) {
        const endpoint = site === 'Y' ? '/artist.json?' : '/artists.json?only=id,name,other_names,urls&search[is_deleted]=false&';
        let rows;
        try {
          const response = await request(site, endpoint + 'limit=' + limit + '&page=' + cursor);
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
          if (done) {
            db.prepare('DELETE FROM artist_profile_key WHERE site=? AND generation=?').run(site, generation);
            db.prepare('DELETE FROM artist_profile WHERE site=? AND generation=?').run(site, generation);
          }
          return true;
        });
        if (done || !added) return done ? 'ready' : undefined;
        cursor = next;
      }
      return 'continue';
    },
  };
}

export function createProfileCache(db) {
  let index;
  let running;
  let remaining = [];
  return async (request, pages, onReady) => {
    index ??= openIndex(db);
    if (running && !onReady) return index;
    const sites = onReady ? remaining : ['Y', 'D'];
    running ??= Promise.all(sites.map(async site => {
      const result = await index.refresh(site, request, pages);
      if (result === 'ready') await onReady?.();
      if (result === 'continue') return site;
    })).then(results => { remaining = results.filter(Boolean); })
      .finally(() => { running = null; });
    await running;
    return index;
  };
}
