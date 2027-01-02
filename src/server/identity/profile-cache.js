import { createProfileTags } from './profile-tags.js';
import { createProfileExternalLinks } from './profile-external-links.js';
import { galleryBooruOrigin } from '../../shared/gallery-booru.js';
import { enqueueWrite, withTransaction } from '../db.js';
import { walBackpressureDelayMs } from '../db-lifecycle.js';
import { setImmediate as yieldTurn, setTimeout as delay } from 'node:timers/promises';
import { parseHomepageUrl } from '../platform/profile.js';
import { artistRecordUrls } from '../platform/artist-record-links.js';
import { outcomeFromResponse, parseRetryAfterMs } from '../platform/failure.js';
import { isLineFault } from '../platform/network-health.js';

// 问题：画师资料缓存 24h 刷新过频且后台批量写删无背压会顶高 WAL；延长至 7 天并在 WAL 偏高时主动让步
export const PROFILE_FRESHNESS_MS = 7 * 24 * 60 * 60 * 1000;

const normalize = name => name.normalize('NFKC').trim().toLowerCase().replace(/ +/g, '_');
export const freshnessCutoff = (now = Date.now()) => now - PROFILE_FRESHNESS_MS;
const RETIRE_BATCH = 500;

async function applyWalBackpressure(db, signal) {
  if (signal?.aborted) return;
  const dbFile = typeof db.location === 'function' ? db.location() : null;
  const waitMs = walBackpressureDelayMs(dbFile, { paceMs: 0 });
  if (waitMs > 0 && !signal?.aborted) {
    await delay(waitMs, undefined, { signal, ref: false }).catch(() => {});
  }
}

async function requestPage(request, site, path, signal, wait, failed) {
  for (let attempt = 0; !signal?.aborted; attempt++) {
    let response;
    let reason;
    try {
      response = await request(site, path);
      if (signal?.aborted) return;
      reason = outcomeFromResponse({ headers: {}, ...response });
      if (reason === 'ok') {
        const rows = JSON.parse(response.body);
        if (Array.isArray(rows) && rows.every(row => (galleryBooruOrigin(site) ? row?.id === path : /^[1-9]\d*$/.test(row?.id)) && typeof row.name === 'string' && row.name.trim())) {
          return rows;
        }
        reason = 'invalid_rows';
      }
    } catch (error) {
      if (signal?.aborted) return;
      reason = error instanceof SyntaxError ? 'invalid_json' : 'request_failed';
    }
    await failed(reason);
    const temporary = isLineFault(reason) || reason === 'request_failed' || reason === 'http_429' || /^http_5\d\d$/.test(reason);
    if (!wait || (!signal && attempt >= 2) || !temporary) return;
    const retryAfter = parseRetryAfterMs(response?.headers?.retryAfter, Date.now());
    try {
      await wait(Math.max(Math.min(60000, 1000 * 2 ** attempt), retryAfter), undefined, { signal });
    } catch (error) {
      if (!signal?.aborted) throw error;
      return;
    }
  }
}

async function retireGenerations(db, site, generation, signal, yieldBackground) {
  for (const table of ['artist_profile_key', 'artist_profile']) {
    const remove = db.prepare(`DELETE FROM ${table} WHERE rowid IN (
      SELECT rowid FROM ${table} WHERE site=? AND generation>0 AND generation<? LIMIT ?)`);
    while (!signal?.aborted) {
      await yieldBackground();
      if (signal?.aborted) return;
      const removed = await enqueueWrite(db, () => remove.run(site, generation, RETIRE_BATCH));
      if (removed.changes < RETIRE_BATCH) break;
      await applyWalBackpressure(db, signal);
    }
    if (signal?.aborted) return;
  }
}

function keysOf(row) {
  const aliases = Array.isArray(row.other_names) ? row.other_names : String(row.other_names ?? '').split(/[,\n]/);
  const keys = [row.name, ...aliases].filter(name => typeof name === 'string' && name.trim())
    .map(name => ['name', normalize(name), name]);
  const { urls, inactiveUrls = [] } = artistRecordUrls(row);
  for (const url of inactiveUrls) keys.push(['url', null, url]);
  for (const url of urls) {
    const account = parseHomepageUrl(url, 'https://www.pixiv.net');
    const key = account ? account.platform + ':' + account.stableUid : null;
    keys.push(['url', key, url]);
  }
  return keys;
}

function ensureTables(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS artist_profile_sync (
    site TEXT PRIMARY KEY, generation INTEGER, cursor TEXT, refreshed INTEGER);
    CREATE TABLE IF NOT EXISTS artist_profile_error (
      site TEXT PRIMARY KEY, cursor TEXT, reason TEXT, failed_at INTEGER);
    CREATE TABLE IF NOT EXISTS artist_profile (
      site TEXT, generation INTEGER, uid TEXT, name TEXT, PRIMARY KEY(site,generation,uid));
    CREATE TABLE IF NOT EXISTS artist_profile_key (
      site TEXT, generation INTEGER, uid TEXT, kind TEXT, lookup TEXT, raw TEXT,
      PRIMARY KEY(site,generation,uid,kind,raw));
    CREATE INDEX IF NOT EXISTS profile_lookup ON artist_profile_key(kind,lookup,site,generation,uid);`);
}

export { createProfileExternalLinks };

export function createProfilePages(db) {
  ensureTables(db);
  const externalLinks = createProfileExternalLinks(db);
  db.exec('CREATE TABLE IF NOT EXISTS artist_profile_page (site TEXT, uid TEXT, refreshed INTEGER, PRIMARY KEY(site,uid))');
  const stamp = db.prepare('INSERT OR REPLACE INTO artist_profile_page VALUES (?,?,?)');
  const fresh = db.prepare('SELECT refreshed FROM artist_profile_page WHERE site=? AND uid=?');
  const remove = db.prepare('DELETE FROM artist_profile_key WHERE site=? AND generation=0 AND uid=?');
  const insert = db.prepare('INSERT OR IGNORE INTO artist_profile_key VALUES (?,0,?,?,?,?)');
  const links = db.prepare('SELECT lookup,raw FROM artist_profile_key WHERE site=? AND generation=0 AND uid=?');
  return {
    read(site, uid) {
      if (fresh.get(site, uid)?.refreshed >= freshnessCutoff()) return links.all(site, uid);
    },
    save(site, uid, urls, name = '') {
      withTransaction(db, () => {
        remove.run(site, uid);
        for (const key of keysOf({ urls })) insert.run(site, uid, ...key);
        externalLinks.saveRecord(site, uid, name, { urls });
        stamp.run(site, uid, Date.now());
      });
    },
  };
}

function openIndex(db) {
  ensureTables(db);
  const externalLinks = createProfileExternalLinks(db);
  const state = db.prepare('SELECT * FROM artist_profile_sync WHERE site=?');
  const profile = db.prepare('INSERT OR IGNORE INTO artist_profile VALUES (?,?,?,?)');
  const insert = db.prepare('INSERT OR IGNORE INTO artist_profile_key VALUES (?,?,?,?,?,?)');
  const partial = site => site === 'D' || Boolean(galleryBooruOrigin(site));
  const visible = db.prepare('SELECT site,generation,refreshed FROM artist_profile_sync');
  const find = db.prepare(`SELECT DISTINCT p.site,p.uid,p.name FROM artist_profile_key k
    JOIN artist_profile p USING(site,generation,uid)
    WHERE k.kind=? AND k.lookup=? AND k.site=? AND k.generation=?`);
  const links = db.prepare(`SELECT lookup,raw FROM artist_profile_key
    WHERE site=? AND uid=? AND kind='url' AND generation=?`);
  return {
    reader(since, sites) {
      const allowed = sites ? new Set(sites) : null;
      function generationOf(row) {
        if (!row || (allowed && !allowed.has(row.site))) return;
        if (row.generation === 0 && partial(row.site)) return 1;
        if (row.refreshed >= since) return row.generation;
      }
      function lookup(kind, key) {
        return visible.all().flatMap(row => {
          const generation = generationOf(row);
          return generation ? find.all(kind, key, row.site, generation) : [];
        });
      }
      return {
        sites: sites ?? visible.all().map(row => row.site),
        byName: name => lookup('name', normalize(name)),
        byAccount: key => lookup('url', key),
        links(row) {
          const generation = generationOf(state.get(row.site));
          return generation ? links.all(row.site, row.uid, generation) : [];
        },
      };
    },
    async refresh(site, request, pages, signal, wait, progress, yieldBackground = yieldTurn) {
      const previous = state.get(site);
      if (previous?.refreshed >= freshnessCutoff()) {
        if (pages === Infinity) await retireGenerations(db, site, previous.generation, signal, yieldBackground);
        return 'current';
      }
      if (previous?.generation && pages !== Infinity) return 'continue';
      const generation = previous?.generation ?? 0;
      const incremental = !generation && partial(site);
      if (incremental && previous) {
        if (pages !== Infinity) return 'continue';
        progress();
      }
      let cursor = previous?.cursor ?? '1';
      const tags = galleryBooruOrigin(site) ? createProfileTags(db, site) : null;
      const danbooru = site === 'D';
      const limit = danbooru ? 200 : 25;
      for (let count = 0; count < pages; count++) {
        if (signal?.aborted) return;
        const endpoint = danbooru ? '/artists.json?only=id,name,other_names,urls,url_string&search[is_deleted]=false&' : '/artist.json?';
        const candidate = tags?.next(cursor);
        const failed = async reason => {
          const position = candidate ? String(candidate.id) : cursor;
          await enqueueWrite(db, () => {
            db.prepare('INSERT OR REPLACE INTO artist_profile_error VALUES (?,?,?,?)').run(site, position, reason, Date.now());
          });
          console.warn('artist profile refresh failed', site, position, reason);
        };
        const path = tags ? candidate && normalize(candidate.name)
          : endpoint + 'limit=' + limit + '&page=' + cursor;
        const rows = path ? await requestPage(request, site, path, signal, wait, failed) : [];
        if (!rows || signal?.aborted) return;
        const done = tags ? !candidate : rows.length < limit;
        const next = done ? null : tags ? candidate.next : danbooru ? 'b' + Math.min(...rows.map(row => Number(row.id)))
          : String(Number(cursor) + 1);
        if (!done && cursor.startsWith('b') && Number(next.slice(1)) >= Number(cursor.slice(1))) return failed('stalled_cursor');
        if (rows.length || !done) await yieldBackground();
        if (signal?.aborted) return;
        const added = await enqueueWrite(db, () => {
          let fresh = 0;
          for (const row of rows) {
            const uid = String(row.alias_id || row.id);
            const id = [site, generation + 1, uid];
            if (row.is_deleted) continue;
            if (!row.alias_id) fresh += profile.run(...id, row.name).changes;
            for (const key of keysOf(row)) fresh += insert.run(...id, ...key).changes;
            externalLinks.saveRecord(site, uid, row.alias_id ? '' : row.name, row);
          }
          if (!tags && !done && !fresh) return false;
          tags?.commit(candidate);
          db.prepare('DELETE FROM artist_profile_error WHERE site=?').run(site);
          db.prepare('INSERT OR REPLACE INTO artist_profile_sync VALUES (?,?,?,?)')
            .run(site, generation + Number(done), next, done ? Date.now() : 0);
          return true;
        });
        if (done) {
          if (generation) await retireGenerations(db, site, generation + 1, signal, yieldBackground);
          return 'ready';
        }
        if (!added) return failed('no_progress');
        if (incremental && rows.length) progress();
        await applyWalBackpressure(db, signal);
        cursor = next;
      }
      return 'continue';
    },
  };
}

export function createProfileCache(db) {
  let index;
  const running = new Map();
  const remaining = new Set();
  async function load(request, pages, onReady, options = {}) {
    const { signal, currentOnly, wait = signal && delay, onSite } = options;
    index ??= openIndex(db);
    const sources = request.sites ?? ['Y', 'D'];
    const reader = index.reader(currentOnly ? freshnessCutoff() : 0, sources);
    await Promise.all(sources.map(async site => {
      let job = running.get(site);
      if (job && pages !== Infinity) return;
      if (job?.bounded) {
        await job.promise;
        job = running.get(site);
      }
      if (!job) {
        if (onReady && !remaining.has(site)) return;
        remaining.delete(site);
        const progress = () => options.onProgress?.(reader);
        const promise = index.refresh(site, request, pages, signal, wait, progress, options.yieldBackground).then(result => {
          if (result === 'continue') remaining.add(site);
          return result;
        }).finally(() => running.delete(site));
        job = { bounded: pages !== Infinity, promise };
        running.set(site, job);
      }
      const result = await job.promise;
      if (result === 'ready' || result === 'current') await onSite?.(reader);
      if (result === 'ready') await onReady?.();
    }));
    return reader;
  };
  load.readLocal = (sites) => {
    index ??= openIndex(db);
    return index.reader(0, sites);
  };
  return load;
}
