// 协议（§11 行 7）：GET /post.json?tags=&pid=&limit= → 作品（id/md5/file_url/tags/width/height/source）；
//                   GET /artist.json?name= → 画师；GET /tag.json?name= → 标签。
// 取数一律经 http-get（唯一出网点）；故障与解析共用同一结果与同一分类（failure.outcomeFromResponse）。
// baseUrl 注入（组合根/refresh 自 source_adapter.target_domain 提供）；Y 域名只允许 yande.re。

import { httpGet, galleryGet } from '../http-get.js';
import { outcomeFromResponse } from '../failure.js';
import { externalLinksOfHtml, artistRecordUrls } from '../artist-record-links.js';
import { postFamily, workIdOf } from './booru-work-id.js';
import { artistById, artistLookup, artistRecord } from './booru-artist.js';
import { booruArtistUrl, isYandeArtistWiki } from '../profile.js';

export function toPostedAtMs(raw, unit) {
  if (raw == null || raw === '') return null;
  if (unit === 'seconds') {
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.trunc(n * 1000) : null;
  }
  const parsed = Date.parse(String(raw));
  return Number.isFinite(parsed) ? parsed : null;
}

// Y 标签分类（include_tags）：响应可能给字符串、名字数组，或名字→类型对象；
// 查询级 tags 表用于给字符串/数组补类型，不把未出现在本条作品里的标签并入。
export function galleryTagTypes(post) {
  const types = {};
  for (const [key, value] of Object.entries(post)) {
    if (!key.startsWith('tags_') || typeof value !== 'string') continue;
    for (const tag of value.split(/\s+/)) types[tag] = key.slice(5);
  }
  return types;
}

function tagFactsOf(rawTags, queryTypes) {
  const typesFrom = (names) => {
    if (!queryTypes || typeof queryTypes !== 'object') return {};
    const types = {};
    for (const name of names) {
      if (typeof queryTypes[name] === 'string' && queryTypes[name] !== '') types[name] = queryTypes[name];
    }
    return types;
  };
  if (typeof rawTags === 'string') {
    const tags = rawTags.split(/\s+/).filter(Boolean);
    return { tags, tagTypes: typesFrom(tags) };
  }
  if (Array.isArray(rawTags)) {
    const tags = rawTags.filter((tag) => typeof tag === 'string' && tag !== '');
    return { tags, tagTypes: typesFrom(tags) };
  }
  if (rawTags && typeof rawTags === 'object') {
    const tags = Object.keys(rawTags);
    const types = {};
    for (const tag of tags) {
      if (typeof rawTags[tag] === 'string' && rawTags[tag] !== '') types[tag] = rawTags[tag];
    }
    return { tags, tagTypes: types };
  }
  return { tags: [], tagTypes: {} };
}

// 列表抓取已返回 file_url/sample_url/preview_url，缓存供 cover/fetcher.js 直接复用，
// 避免每张未缓存封面再额外发一次 post.json?tags=id:<pid> 元数据请求（失效时由 fetcher 淘汰回退）。
const WORK_CACHE_LIMIT = 20000;
const WORK_CACHE_TTL_MS = 30 * 60 * 1000;

export function createMoebooruClient({ origin, headers, gallery, request = galleryGet }) {
  const workCache = new Map();

  function rememberWork(work) {
    if (!work?.sourcePid || !(work.sampleUrl || work.previewUrl || work.fileUrl)) return;
    const key = String(work.sourcePid);
    workCache.delete(key);
    workCache.set(key, {
      url: work.fileUrl ?? null,
      previewUrl: work.previewUrl ?? null,
      sampleUrl: work.sampleUrl ?? null,
      fileExt: work.fileExt ?? null,
      tags: work.tags ?? null,
      illustType: work.illustType ?? null,
      at: Date.now(),
    });
    if (workCache.size > WORK_CACHE_LIMIT) {
      workCache.delete(workCache.keys().next().value);
    }
  }

  function cachedWork(sourcePid) {
    const key = String(sourcePid);
    const entry = workCache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.at > WORK_CACHE_TTL_MS) {
      workCache.delete(key);
      return null;
    }
    return entry;
  }

  function evictCachedWork(sourcePid) {
    workCache.delete(String(sourcePid));
  }

  async function getJson(path, egress) {
    const res = await request(`${origin}${path}`, { timeoutMs: 10000, headers, egress });
    const outcome = outcomeFromResponse(res);
    if (outcome !== 'ok') return { ok: false, outcome, retryAfter: res.headers.retryAfter, records: [] };
    let body = null;
    try {
      body = JSON.parse(res.body);
    } catch {
      return { ok: false, outcome: 'read_failed', records: [] };
    }
    return { ok: true, outcome, body, records: [] };
  }

  return {
    origin,
    async fetchPosts({ tags, page: startPage, limit = 20, egress, fullCatalog = false } = {}) {
      // 135：整账号目录（fullCatalog）按原件 searchURI 的 page 参数逐页取到短页为止；
      // 「遍历结束」因此有真实依据，不再把一页 20 条当成全部目录。
      // 原件站点配置不声明 paginate，默认 'page'（第 1 页起，见冻结原件 :6044-6052、:6623）。
      // 非目录查询保持单页行为与既有请求形状。
      // 每页作品连同该页 tags 分类表一起收集：分页不得用末页分类覆盖前面页的归属
      //（GM-209 seq 604 / GM-309 seq 609：真实标签分类随作品出料，缺失不冒充 general）。
      const fromGallery = gallery && (fullCatalog || /^id:\d+$/.test(tags));
      const entries = [];
      const seen = new Set();
      let shape = 'array';
      let outcome = 'ok';
      for (let page = startPage ?? 1; ; page += 1) {
        const q = new URLSearchParams();
        q.set('api_version', '2');
        q.set('include_tags', '1');
        if (tags) q.set('tags', tags);
        if (startPage != null || fullCatalog) q.set('page', String(page));
        q.set('limit', String(limit));
        const res = fromGallery ? await gallery(tags, egress) : await getJson(`/post.json?${q}`, egress);

        if (!res.ok) return { ok: false, outcome: res.outcome, retryAfter: res.retryAfter, works: [] };
        // api_version=2&include_tags=1 的正文是 {posts,tags}；旧式/假站点仍可能直接给数组。
        // 正文既非数组也无 posts 数组＝协议不兼容；空数组是合法协议下的空结果，两者不得混为一谈。
        const list = Array.isArray(res.body) ? res.body : Array.isArray(res.body?.posts) ? res.body.posts : null;
        // 135：整账号目录任一页协议不兼容＝本轮无法证明目录已取全，不得写成遍历结束；
        // 单页查询沿用既有 shape:'invalid' 结果，由调用方决定。
        if (list === null) {
          if (fullCatalog) return { ok: false, outcome: 'read_failed', works: [] };
          return { ok: true, outcome: res.outcome, shape: 'invalid', works: [] };
        }
        shape = Array.isArray(res.body) ? 'array' : 'wrapped';
        const pageTypes = !Array.isArray(res.body) && res.body?.tags && typeof res.body.tags === 'object'
          ? res.body.tags
          : null;
        outcome = res.outcome;
        // 只并入本页新增作品；整页重复＝该站不按 page 翻页，无法证明目录已取全。
        // 135：目录页出现不可解析条目（null/非对象/无正整数 id）＝本页不能作为遍历结束依据，
        // 短页只对「每一条都可解析」的页成立，不得以原始数组长度把损坏页写成完成。
        const fresh = [];
        for (const post of list) {
          const sourcePid = post != null && typeof post === 'object' && !Array.isArray(post)
            ? workIdOf(post.id)
            : null;
          if (fullCatalog && sourcePid === null) return { ok: false, outcome: 'read_failed', works: [] };
          if (sourcePid !== null) {
            if (seen.has(sourcePid)) continue;
            seen.add(sourcePid);
          }
          fresh.push({ post, types: fromGallery ? galleryTagTypes(post) : pageTypes, sourcePid });
        }
        entries.push(...fresh);
        if (fromGallery || !fullCatalog || list.length < limit) break;
        if (fresh.length === 0) return { ok: false, outcome: 'read_failed', works: [] };
      }
      // 作品身份只认正整数 id：缺 id / null 不得字符串化成 'null'/'undefined' 冒充身份；
      // 非对象条目（含 null）是协议不兼容，交调用方结构化拒绝，不在映射里抛 TypeError。
      const works = entries
        .filter(({ post }) => post != null && typeof post === 'object' && !Array.isArray(post))
        .map(({ post, types, sourcePid }) => {
          const { tags: names, tagTypes } = tagFactsOf(post.tags, types);
          const artistTag = names.find((tag) => tagTypes[tag] === 'artist')
            ?? names.find((tag) => tag.startsWith('artist:'))?.slice('artist:'.length)
            ?? '';
          return {
            sourcePid: sourcePid ?? '',
            ...postFamily(post),
            artistTag,
            contentKey: post.md5 ?? null,
            originUrl: post.source ?? null,
            ...(names.length > 0 ? { tags: names } : {}),
            ...(Object.keys(tagTypes).length > 0 ? { tagTypes } : {}),
            width: post.width ?? null,
            height: post.height ?? null,
            previewUrl: post.preview_url || null,
            sampleUrl: post.sample_url || null,
            fileUrl: post.file_url ?? null,
            fileExt: post.file_ext ?? null,
            galleryName: post.galleryName,
            fileSize: post.file_size ?? null,
            variants: [
              { type: 'jpeg', url: post.jpeg_url ?? null, size: post.jpeg_file_size ?? null, width: post.jpeg_width ?? null, height: post.jpeg_height ?? null },
            ].filter((v) => v.url),
            postedAt: toPostedAtMs(post.created_at, 'seconds'),
          };
        });
      for (const work of works) rememberWork(work);
      return {
        ok: true,
        outcome,
        shape,
        works,
        invalidPost: works.length !== entries.length || works.some((work) => work.sourcePid === ''),
      };
    },
    // 冻结原件 getPostDetail：同一 id: 查询带 api_version=2&include_tags=1，取名字→分类表。
    async fetchPostTags({ id, egress, verifyId = false } = {}) {
      const q = new URLSearchParams();
      q.set('api_version', '2');
      q.set('tags', `id:${id}`);
      q.set('include_tags', '1');
      q.set('limit', '20');
      const res = await getJson(`/post.json?${q}`, egress);
      if (!res.ok) return { ok: false, outcome: res.outcome, retryAfter: res.retryAfter, tags: {} };
      const { posts, tags = {} } = res.body ?? {};
      if (!verifyId && posts === undefined) return { ok: true, outcome: res.outcome, tags };
      const matches = Array.isArray(posts) ? posts.filter((post) => workIdOf(post?.id) === String(id)) : [];
      if (matches.length !== 1) return { ok: false, outcome: 'identity_mismatch', tags: {} };
      const [post] = matches;
      const { tags: orderedTags, tagTypes } = tagFactsOf(post.tags, tags);
      return {
        ok: true, outcome: res.outcome, tags: tagTypes, orderedTags,
        work: { originUrl: post.source ?? null, contentKey: post.md5 ?? null, fileUrl: post.file_url ?? null },
      };
    },
    async fetchPostByMd5(md5) {
      const res = await getJson('/post.json?api_version=2&include_tags=1&limit=2&tags=md5%3A' + md5);
      if (!res.ok) return res;
      const posts = res.body?.posts;
      const post = Array.isArray(posts) && posts.length === 1 && posts[0];
      const id = post && workIdOf(post.id);
      if (!id || String(post.md5).toLowerCase() !== md5) return { ok: false, outcome: 'identity_mismatch' };
      const { tags: orderedTags, tagTypes: tags } = tagFactsOf(post.tags, res.body.tags);
      return { ok: true, id, tags, orderedTags };
    },
    async fetchArtistById(id) {
      const res = await getJson(`/artist.json?id=${id}`);
      return artistById(res, id);
    },
    async fetchArtist(name, { egress } = {}) {
      const res = await getJson(`/artist.json?name=${encodeURIComponent(name)}`, egress);
      if (!res.ok) return { ok: false, outcome: res.outcome, retryAfter: res.retryAfter, artist: null };
      return artistLookup(res, name);
    },
    // Artist record urls plus the artist wiki page links. Both are external-link facts;
    // whether any of them identifies a Pixiv account is decided by identity/artist-links.js.
    async fetchArtistLinks({ id, name, egress } = {}) {
      if (typeof name !== 'string' || name === '') {
        return { ok: false, outcome: 'missing_name', urls: [], wikiUrls: [] };
      }
      const record = await getJson(`/artist.json?name=${encodeURIComponent(name)}`, egress);
      const { row, recordId, own } = artistRecord(record, name, id);
      if (!recordId) {
        return { ok: record.ok, outcome: record.outcome, retryAfter: record.retryAfter, urls: [], wikiUrls: [] };
      }
      const links = row && own ? artistRecordUrls(row) : { urls: [] };
      const page = await httpGet(booruArtistUrl('Y', recordId, origin), {
        timeoutMs: 10000, headers, egress,
      });
      // Y 把画师 ID 页重定向到同名 Wiki。只认当前来源、当前画师的规范地址。
      const artistWiki = own && isYandeArtistWiki(page.finalUrl, origin, name);
      const wikiOutcome = outcomeFromResponse(page, { verifyEndpoint: !artistWiki });
      const wikiUrls = wikiOutcome === 'ok' ? externalLinksOfHtml(page.body) : [];
      return {
        ok: record.ok || wikiOutcome === 'ok',
        outcome: record.ok ? wikiOutcome ?? 'ok' : record.outcome,
        retryAfter: record.retryAfter ?? page.headers?.retryAfter,
        recordId,
        ...links,
        wikiUrls,
        wikiOutcome,
      };
    },
    async fetchTag(name) {
      const res = await getJson(`/tag.json?name=${encodeURIComponent(name)}`);
      if (!res.ok) return { ok: false, outcome: res.outcome, tag: null };
      const row = Array.isArray(res.body) ? res.body[0] : res.body;
      return { ok: true, outcome: res.outcome, tag: row ? { id: String(row.id), name: row.name, count: row.count ?? null } : null };
    },
    cachedWork,
    evictCachedWork,
  };
}
