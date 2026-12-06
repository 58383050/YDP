// Danbooru 适配器（§11 行 8）：GET /posts.json?tags=&limit= → id/md5/tag_string/file_url/source；
// GET /artists.json?search[name]= → 画师。认证失败 401 与限流 429 同一路径注入与分类。
// tag_string 单源落地不合并（611 口径由 metadata 域保证）；source 原文入 origin_url（含页形态不转写）。

import { httpGet } from '../http-get.js';
import { outcomeFromResponse } from '../failure.js';
import { toPostedAtMs } from './yandere.js';

const DANBOORU_ORIGIN = 'https://danbooru.donmai.us';

function splitTags(value) {
  return typeof value === 'string' ? value.split(/\s+/).filter(Boolean) : [];
}

function postTagFacts(post) {
  const artists = splitTags(post.tag_string_artist);
  const artistTag = artists.join(' ');
  if (typeof post.tag_string !== 'string') return { artistTag };

  const tags = splitTags(post.tag_string);
  const categories = [
    ['artist', artists],
    ['copyright', splitTags(post.tag_string_copyright)],
    ['character', splitTags(post.tag_string_character)],
    ['general', splitTags(post.tag_string_general)],
    ['general', splitTags(post.tag_string_meta)],
  ];
  const entries = categories.flatMap(([type, names]) => names.map((name) => [name, type]));
  return { artistTag, tags, ...(entries.length ? { tagTypes: Object.fromEntries(entries) } : {}) };
}

export function createDanbooruClient({ origin = DANBOORU_ORIGIN, headers } = {}) {
  async function getJson(path, egress) {
    const res = await httpGet(`${origin}${path}`, { timeoutMs: 10000, headers, egress });
    const outcome = outcomeFromResponse(res);
    if (outcome !== 'ok') return { ok: false, outcome, retryAfter: res.headers.retryAfter };
    try {
      return { ok: true, outcome, body: JSON.parse(res.body) };
    } catch {
      return { ok: false, outcome: 'read_failed' };
    }
  }

  return {
    origin,
    async fetchPosts({ tags, artistUid, limit = 20, egress, fullCatalog = false } = {}) {
      const q = new URLSearchParams();
      if (artistUid !== undefined) {
        const artist = await getJson(`/artists/${encodeURIComponent(artistUid)}.json`, egress);
        if (!artist.ok) return { ok: false, outcome: artist.outcome, works: [] };
        if (String(artist.body?.id) !== artistUid || typeof artist.body?.name !== 'string' ||
            !/^\S+$/.test(artist.body.name)) {
          return { ok: false, outcome: 'read_failed', works: [] };
        }
        tags = artist.body.name;
      }
      if (tags) q.set('tags', tags);
      q.set('limit', String(limit));
      const list = [];
      let boundary = Infinity;
      for (;;) {
        const res = await getJson(`/posts.json?${q}`, egress);
        if (!res.ok) return { ok: false, outcome: res.outcome, works: [] };
        if (!Array.isArray(res.body)) return { ok: false, outcome: 'read_failed', works: [] };
        list.push(...res.body);
        if (!fullCatalog || res.body.length < limit) break;
        // Danbooru's before-ID cursor avoids the numbered-page limit.
        const oldest = res.body.at(-1)?.id;
        if (!Number.isSafeInteger(oldest) || oldest <= 0 || oldest >= boundary) {
          return { ok: false, outcome: 'read_failed', works: [] };
        }
        boundary = oldest;
        q.set('page', `b${oldest}`);
      }
      return {
        ok: true,
        outcome: 'ok',
        works: list.map((p) => ({
          sourcePid: String(p.id),
          ...postTagFacts(p),
          contentKey: p.md5 ?? null,
          originUrl: p.source ?? null,
          fileUrl: p.file_url ?? null,
          fileSize: p.file_size ?? null,
          width: p.image_width ?? null,
          height: p.image_height ?? null,
          postedAt: toPostedAtMs(p.created_at, 'iso'),
        })),
      };
    },
    async fetchPost(id, { egress, verifyId = false } = {}) {
      const res = await getJson(`/posts/${encodeURIComponent(id)}.json`, egress);
      if (!res.ok) return { ...res, work: null };
      const post = res.body ?? {};
      if (verifyId && String(post.id) !== String(id)) return { ok: false, outcome: 'identity_mismatch', work: null };
      return {
        ok: true,
        outcome: res.outcome,
        work: {
          artistTag: typeof post.tag_string_artist === 'string' ? post.tag_string_artist.trim() : '',
          ...(verifyId && { originUrl: post.source ?? null }),
        },
      };
    },
    async fetchArtist(name, { egress } = {}) {
      const res = await getJson(`/artists.json?search[name]=${encodeURIComponent(name)}`, egress);
      if (!res.ok) return { ...res, artist: null };
      // R-07：按名字查询必须精确匹配，近似名不得取首条；查无＝ok:true + artist:null。
      const rows = Array.isArray(res.body) ? res.body : [];
      const row = rows.find((candidate) => candidate && String(candidate.name) === String(name));
      return { ok: true, outcome: res.outcome, artist: row ? { id: String(row.id), name: row.name } : null };
    },
  };
}
