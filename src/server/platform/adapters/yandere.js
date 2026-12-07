// Moebooru 家族适配器（Yande.re；Konachan 复用同一端点与正文协议——§11 行 9「同端点同解析器」，
// 单一解析实现，konachan.js 经本文件构造 .com 客户端，禁止第二套解析）。
// 协议（§11 行 7）：GET /post.json?tags=&pid=&limit= → 作品（id/md5/file_url/tags/width/height/source）；
//                   GET /artist.json?name= → 画师；GET /tag.json?name= → 标签。
// 取数一律经 http-get（唯一出网点）；故障与解析共用同一结果与同一分类（failure.outcomeFromResponse）。
// baseUrl 注入（组合根/refresh 自 source_adapter.target_domain 提供）；Y 域名只允许 yande.re。

import { httpGet } from '../http-get.js';
import { outcomeFromResponse } from '../failure.js';
import { externalLinksOfHtml, recordUrlsOf } from '../artist-record-links.js';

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

export function createMoebooruClient({ origin, headers }) {
  async function getJson(path, egress) {
    const res = await httpGet(`${origin}${path}`, { timeoutMs: 10000, headers, egress });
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
    async fetchPosts({ tags, pid, limit = 20, egress } = {}) {
      const q = new URLSearchParams();
      q.set('api_version', '2');
      q.set('include_tags', '1');
      if (tags) q.set('tags', tags);
      if (pid != null) q.set('pid', String(pid));
      q.set('limit', String(limit));
      const res = await getJson(`/post.json?${q}`, egress);
      if (!res.ok) return { ok: false, outcome: res.outcome, retryAfter: res.retryAfter, works: [] };
      // api_version=2&include_tags=1 的正文是 {posts,tags}；旧式/假站点仍可能直接给数组。
      // 正文既非数组也无 posts 数组＝协议不兼容；空数组是合法协议下的空结果，两者不得混为一谈。
      const list = Array.isArray(res.body) ? res.body : Array.isArray(res.body?.posts) ? res.body.posts : null;
      if (list === null) return { ok: true, outcome: res.outcome, shape: 'invalid', works: [] };
      const queryTypes = !Array.isArray(res.body) && res.body?.tags && typeof res.body.tags === 'object'
        ? res.body.tags
        : null;
      // 作品身份只认正整数 id：缺 id / null 不得字符串化成 'null'/'undefined' 冒充身份；
      // 非对象条目（含 null）是协议不兼容，交调用方结构化拒绝，不在映射里抛 TypeError。
      const works = list
        .filter((p) => p != null && typeof p === 'object' && !Array.isArray(p))
        .map((p) => {
          const { tags: names, tagTypes } = tagFactsOf(p.tags, queryTypes);
          const artistTag = names.find((tag) => tagTypes[tag] === 'artist')
            ?? names.find((tag) => tag.startsWith('artist:'))?.slice('artist:'.length)
            ?? '';
          const id = Number(p.id);
          return {
            sourcePid: Number.isInteger(id) && id > 0 ? String(p.id) : '',
            artistTag,
            contentKey: p.md5 ?? null,
            originUrl: p.source ?? null,
            ...(names.length > 0 ? { tags: names } : {}),
            ...(Object.keys(tagTypes).length > 0 ? { tagTypes } : {}),
            width: p.width ?? null,
            height: p.height ?? null,
            coverUrl: p.sample_url || null,
            fileUrl: p.file_url ?? null,
            fileSize: p.file_size ?? null,
            variants: [
              { type: 'jpeg', url: p.jpeg_url ?? null, size: p.jpeg_file_size ?? null, width: p.jpeg_width ?? null, height: p.jpeg_height ?? null },
            ].filter((v) => v.url),
            postedAt: toPostedAtMs(p.created_at, 'seconds'),
          };
        });
      return {
        ok: true,
        outcome: res.outcome,
        shape: Array.isArray(res.body) ? 'array' : 'wrapped',
        works,
        invalidPost: works.length !== list.length || works.some((work) => work.sourcePid === ''),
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
      if (!verifyId) return { ok: true, outcome: res.outcome, tags };
      const matches = Array.isArray(posts) ? posts.filter((post) => String(post?.id) === String(id)) : [];
      if (matches.length !== 1) return { ok: false, outcome: 'identity_mismatch', tags: {} };
      const [post] = matches;
      return {
        ok: true, outcome: res.outcome, tags: tagFactsOf(post.tags, tags).tagTypes,
        work: { originUrl: post.source ?? null, contentKey: post.md5 ?? null, fileUrl: post.file_url ?? null },
      };
    },
    async fetchArtist(name, { egress } = {}) {
      const res = await getJson(`/artist.json?name=${encodeURIComponent(name)}`, egress);
      if (!res.ok) return { ok: false, outcome: res.outcome, retryAfter: res.retryAfter, artist: null };
      // R-07：按名字查询必须精确匹配，近似名不得取首条；查无＝ok:true + artist:null。
      const rows = Array.isArray(res.body) ? res.body : [];
      const row = rows.find((candidate) => candidate && String(candidate.name) === String(name));
      return { ok: true, outcome: res.outcome, artist: row ? { id: String(row.id), name: row.name } : null };
    },
    // Artist record urls plus the artist wiki page links. Both are external-link facts;
    // whether any of them identifies a Pixiv account is decided by identity/artist-links.js.
    async fetchArtistLinks({ id, name, egress } = {}) {
      if (typeof name !== 'string' || name === '') {
        return { ok: false, outcome: 'missing_name', urls: [], wikiUrls: [] };
      }
      const record = await getJson(`/artist.json?name=${encodeURIComponent(name)}`, egress);
      const rows = record.ok && Array.isArray(record.body) ? record.body : [];
      const row = rows.find((candidate) => candidate && String(candidate.name) === String(name));
      // A same-name row with another id is a different artist: its urls are not this record's facts.
      const own = !(row && id != null && String(row.id) !== String(id));
      const urls = row && own ? recordUrlsOf(row.urls) : [];
      let wikiUrls = [];
      let wikiOutcome = null;
      let wikiRetryAfter;
      if (id != null) {
        const page = await httpGet(`${origin}/artist/show/${encodeURIComponent(id)}`, {
          timeoutMs: 10000, headers, egress,
        });
        wikiOutcome = outcomeFromResponse(page);
        if (wikiOutcome === 'ok') wikiUrls = externalLinksOfHtml(page.body);
        wikiRetryAfter = page.headers?.retryAfter;
      }
      return {
        ok: record.ok || wikiOutcome === 'ok',
        outcome: record.ok ? wikiOutcome ?? 'ok' : record.outcome,
        retryAfter: record.retryAfter ?? wikiRetryAfter,
        urls,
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
  };
}
