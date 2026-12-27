// artist_profile 建表外部站点链接持久仓储（055_artist_profile_external_link 唯一写者）。
// 仅保存尚未纳入 account 抓取范围的外部站点 URL（如 fanbox / fantia / patreon / gumroad / afdian 等），
// 不改写 account 与 artist_profile_key 既有语义，供后续全平台建联检索。
import { artistRecordUrls } from '../platform/artist-record-links.js';
import { parseHomepageUrl } from '../platform/profile.js';
import { artistTagLinkOf, catalogLead, workLinkOf } from '../platform/source-url.js';

const PIXIV_BASE = 'https://www.pixiv.net';
const MALFORMED_PERCENT = /%(?![0-9A-Fa-f]{2})/;
const BOORU_HOSTS = new Set([
  'yande.re',
  'danbooru.donmai.us',
  'gelbooru.com',
  'rule34.xxx',
  'sakugabooru.com',
]);

function isBooruHost(host) {
  return BOORU_HOSTS.has(host) || host.endsWith('.yande.re') || host.endsWith('.sakugabooru.com');
}

function normalizeExternalUrl(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || MALFORMED_PERCENT.test(trimmed)) return null;
  const u = URL.parse(trimmed);
  if (!u || (u.protocol !== 'http:' && u.protocol !== 'https:') || u.username || u.password) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  if (!host) return null;
  const defaultPort = (u.protocol === 'http:' && u.port === '80') || (u.protocol === 'https:' && u.port === '443');
  const port = u.port && !defaultPort ? `:${u.port}` : '';
  const pathname = u.pathname.replace(/\/+$/, '');
  return {
    url: trimmed,
    normalizedUrl: `https://${host}${port}${pathname}${u.search}`,
    host,
  };
}

function isCoveredAccountUrl(raw) {
  if (parseHomepageUrl(raw, PIXIV_BASE)) return true;
  if (workLinkOf(raw)) return true;
  const u = URL.parse(raw);
  if (!u) return true;
  if (catalogLead(u) || artistTagLinkOf(u)) return true;
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  return isBooruHost(host);
}

function extractExternalLinks(row) {
  const { urls, inactiveUrls = [] } = artistRecordUrls(row);
  const byNorm = new Map();
  const collect = (list, isActive) => {
    for (const raw of list) {
      if (isCoveredAccountUrl(raw)) continue;
      const parsed = normalizeExternalUrl(raw);
      if (!parsed) continue;
      const prev = byNorm.get(parsed.normalizedUrl);
      if (!prev || (isActive && !prev.isActive) || (isActive === prev.isActive && parsed.url.startsWith('https://') && !prev.url.startsWith('https://'))) {
        byNorm.set(parsed.normalizedUrl, { ...parsed, isActive });
      }
    }
  };
  collect(inactiveUrls, 0);
  collect(urls, 1);
  return [...byNorm.values()];
}

function ensureTable(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS artist_profile_external_link (
    site TEXT NOT NULL,
    uid TEXT NOT NULL,
    profile_name TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL,
    normalized_url TEXT NOT NULL,
    host TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (site, uid, normalized_url)
  );
  CREATE INDEX IF NOT EXISTS idx_artist_profile_external_link_host
    ON artist_profile_external_link (host, normalized_url);
  CREATE INDEX IF NOT EXISTS idx_artist_profile_external_link_norm
    ON artist_profile_external_link (normalized_url, site, uid);`);
}

export function createProfileExternalLinks(db, { clock = Date.now } = {}) {
  ensureTable(db);
  const upsert = db.prepare(`INSERT INTO artist_profile_external_link
    (site, uid, profile_name, url, normalized_url, host, is_active, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(site, uid, normalized_url) DO UPDATE SET
      profile_name = CASE WHEN excluded.profile_name <> '' THEN excluded.profile_name ELSE artist_profile_external_link.profile_name END,
      url = excluded.url,
      host = excluded.host,
      is_active = excluded.is_active,
      updated_at = excluded.updated_at`);
  const byProfile = db.prepare(`SELECT site, uid, profile_name, url, normalized_url, host, is_active, updated_at
    FROM artist_profile_external_link WHERE site = ? AND uid = ? ORDER BY normalized_url`);
  const byNorm = db.prepare(`SELECT site, uid, profile_name, url, normalized_url, host, is_active, updated_at
    FROM artist_profile_external_link WHERE normalized_url = ? ORDER BY site, uid`);
  const byHost = db.prepare(`SELECT site, uid, profile_name, url, normalized_url, host, is_active, updated_at
    FROM artist_profile_external_link WHERE host = ? OR host LIKE '%.' || ? ESCAPE '\\' ORDER BY site, uid, normalized_url`);

  return {
    saveRecord(site, uid, profileName, row) {
      const items = extractExternalLinks(row);
      if (!items.length) return 0;
      const now = clock();
      const key = String(uid);
      const name = typeof profileName === 'string' ? profileName.trim() : '';
      for (const item of items) {
        upsert.run(site, key, name, item.url, item.normalizedUrl, item.host, item.isActive, now);
      }
      return items.length;
    },
    listByProfile(site, uid) {
      return byProfile.all(site, String(uid));
    },
    findByUrl(raw) {
      const parsed = normalizeExternalUrl(raw);
      return parsed ? byNorm.all(parsed.normalizedUrl) : [];
    },
    listByHost(host) {
      const clean = String(host ?? '').trim().toLowerCase().replace(/^www\./, '');
      if (!clean) return [];
      const escaped = clean.replace(/[\\%_]/g, ch => `\\${ch}`);
      return byHost.all(clean, escaped);
    },
  };
}
