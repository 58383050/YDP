// Danbooru 适配器（§11 行 8）：GET /posts.json?tags=&limit= → id/md5/tag_string/file_url/source；
// GET /artists.json?search[name]= → 画师。认证失败 401 与限流 429 同一路径注入与分类。
// tag_string 单源落地不合并（611 口径由 metadata 域保证）；source 原文入 origin_url（含页形态不转写）。

import { httpGet, galleryGet } from '../http-get.js';
import { outcomeFromResponse } from '../failure.js';
import { toPostedAtMs } from './yandere.js';
import { externalLinksOfHtml, artistRecordUrls } from '../artist-record-links.js';
import { postFamily, workIdOf } from './booru-work-id.js';
import { artistById, artistLookup, artistRecord } from './booru-artist.js';
import { booruArtistUrl } from '../profile.js';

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
    ['circle', splitTags(post.tag_string_circle)],
  ];
  const entries = categories.flatMap(([type, names]) => names.map((name) => [name, type]));
  return { artistTag, tags, ...(entries.length ? { tagTypes: Object.fromEntries(entries) } : {}) };
}

export function createDanbooruClient({ origin = DANBOORU_ORIGIN, headers, gallery, request = galleryGet } = {}) {
  async function getJson(path, egress) {
    const res = await request(`${origin}${path}`, { timeoutMs: 10000, headers, egress });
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
      const fromGallery = gallery && !/^pixiv:\d+$/.test(tags) && (fullCatalog || /^id:\d+$/.test(tags));
      const list = [];
      let boundary = Infinity;
      for (;;) {
        const res = fromGallery ? await gallery(tags, egress) : await getJson(`/posts.json?${q}`, egress);

        if (!res.ok) return { ok: false, outcome: res.outcome, ...(res.retryAfter && { retryAfter: res.retryAfter }), works: [] };
        if (!Array.isArray(res.body)) return { ok: false, outcome: 'read_failed', works: [] };
        // 135：目录页任一条目没有正整数作品 id＝本轮无法证明目录已取全，不得写库或报遍历结束。
        for (const post of res.body) {
          const sourcePid = post != null && typeof post === 'object' && !Array.isArray(post)
            ? workIdOf(post.id)
            : null;
          if (fullCatalog && sourcePid === null) return { ok: false, outcome: 'read_failed', works: [] };
          list.push({ post, sourcePid });
        }
        if (fromGallery || !fullCatalog || res.body.length < limit) break;
        // Danbooru's before-ID cursor avoids the numbered-page limit.
        // 正整数身份已由上一段逐条保证，这里只判分页游标必须严格变小。
        const oldest = Number(list.at(-1).sourcePid);
        if (!(oldest < boundary)) return { ok: false, outcome: 'read_failed', works: [] };
        boundary = oldest;
        q.set('page', `b${oldest}`);
      }
      return {
        ok: true,
        outcome: 'ok',
        works: list.map(({ post, sourcePid }) => ({
          sourcePid: sourcePid ?? '',
          ...postFamily(post),
          ...postTagFacts(post),
          contentKey: post.md5 ?? null,
          originUrl: post.source ?? null,
          previewUrl: post.preview_file_url ?? null,
          sampleUrl: post.large_file_url ?? null,
          fileUrl: post.file_url ?? null,
          fileExt: post.file_ext ?? null,
          galleryName: post.galleryName,
          fileSize: post.file_size ?? null,
          width: post.image_width ?? null,
          height: post.image_height ?? null,
          postedAt: toPostedAtMs(post.created_at, 'iso'),
        })),
      };
    },
    async fetchPost(id, { egress, verifyId = false } = {}) {
      const res = await getJson(`/posts/${encodeURIComponent(id)}.json`, egress);
      if (!res.ok) return { ...res, work: null };
      const post = res.body ?? {};
      if ((verifyId || post.id !== undefined) && String(post.id) !== String(id)) return { ok: false, outcome: 'identity_mismatch', work: null };
      return {
        ok: true,
        outcome: res.outcome,
        work: {
          ...postTagFacts(post),
          ...(verifyId && { originUrl: post.source ?? null, contentKey: post.md5 ?? null }),
        },
      };
    },
    async fetchArtistById(id) {
      const res = await getJson(`/artists/${id}.json`);
      return artistById(res, id);
    },
    async fetchArtist(name, { egress } = {}) {
      const res = await getJson(`/artists.json?search[name]=${encodeURIComponent(name)}`, egress);
      if (!res.ok) return { ...res, artist: null };
      return artistLookup(res, name);
    },
    // Artist record urls plus the artist wiki page links (artist page is the fallback when
    // the wiki entry is absent). Pixiv interpretation stays in identity/artist-links.js.
    async fetchArtistLinks({ id, name, egress } = {}) {
      if (typeof name !== 'string' || name === '') {
        return { ok: false, outcome: 'missing_name', urls: [], wikiUrls: [] };
      }
      const record = await getJson(`/artists.json?search[name]=${encodeURIComponent(name)}`, egress);
      const { row, recordId, own } = artistRecord(record, name, id);
      if (!recordId) {
        return { ok: record.ok, outcome: record.outcome, retryAfter: record.retryAfter, urls: [], wikiUrls: [] };
      }
      const links = row && own ? artistRecordUrls(row) : { urls: [] };
      let wikiUrls = [];
      let wikiOutcome = null;
      let pageOutcome = null;
      let wikiRetryAfter;
      if (own) {
        const wiki = await httpGet(`${origin}/wiki_pages/${encodeURIComponent(name.replace(/ /g, '_'))}`, {
          timeoutMs: 10000, headers, egress,
        });
        wikiOutcome = outcomeFromResponse(wiki);
        wikiRetryAfter = wiki.headers?.retryAfter;
        if (wikiOutcome === 'ok') wikiUrls = externalLinksOfHtml(wiki.body);
      }
      if (wikiOutcome !== 'ok') {
        const artistPage = await httpGet(booruArtistUrl('D', recordId, origin), {
          timeoutMs: 10000, headers, egress,
        });
        pageOutcome = outcomeFromResponse(artistPage);
        wikiRetryAfter ??= artistPage.headers?.retryAfter;
        if (pageOutcome === 'ok') wikiUrls = externalLinksOfHtml(artistPage.body);
      }
      return {
        ok: record.ok || wikiOutcome === 'ok' || pageOutcome === 'ok',
        // The wiki failure stays a fact even when the artist page supplied the links.
        outcome: record.ok ? (wikiOutcome === 'ok' || pageOutcome === 'ok' ? 'ok' : wikiOutcome ?? pageOutcome) : record.outcome,
        retryAfter: record.retryAfter ?? wikiRetryAfter,
        recordId,
        ...links,
        wikiUrls,
        wikiOutcome,
        pageOutcome,
      };
    },
  };
}
