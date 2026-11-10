// Danbooru 适配器（§11 行 8）：GET /posts.json?tags=&limit= → id/md5/tag_string/file_url/source；
// GET /artists.json?search[name]= → 画师。认证失败 401 与限流 429 同一路径注入与分类。
// tag_string 单源落地不合并（611 口径由 metadata 域保证）；source 原文入 origin_url（含页形态不转写）。

import { httpGet } from '../http-get.js';
import { outcomeFromResponse } from '../failure.js';

export const DANBOORU_ORIGIN = 'https://danbooru.donmai.us';

export function createDanbooruClient({ origin = DANBOORU_ORIGIN, headers } = {}) {
  async function getJson(path) {
    const res = await httpGet(`${origin}${path}`, { timeoutMs: 10000, headers });
    const outcome = outcomeFromResponse(res);
    if (outcome !== 'ok') return { ok: false, outcome };
    try {
      return { ok: true, outcome, body: JSON.parse(res.body) };
    } catch {
      return { ok: false, outcome: 'read_failed' };
    }
  }

  return {
    origin,
    async fetchPosts({ tags, limit = 20 } = {}) {
      const q = new URLSearchParams();
      if (tags) q.set('tags', tags);
      q.set('limit', String(limit));
      const res = await getJson(`/posts.json?${q}`);
      if (!res.ok) return { ok: false, outcome: res.outcome, works: [] };
      const list = Array.isArray(res.body) ? res.body : [];
      return {
        ok: true,
        outcome: res.outcome,
        works: list.map((p) => ({
          sourcePid: String(p.id),
          contentKey: p.md5 ?? null,
          originUrl: p.source ?? null,
          tags: typeof p.tag_string === 'string' ? p.tag_string.split(/\s+/).filter(Boolean) : [],
          fileUrl: p.file_url ?? null,
        })),
      };
    },
    async fetchArtist(name) {
      const res = await getJson(`/artists.json?search[name]=${encodeURIComponent(name)}`);
      if (!res.ok) return { ok: false, outcome: res.outcome, artist: null };
      const row = Array.isArray(res.body) ? res.body[0] : res.body;
      return { ok: true, outcome: res.outcome, artist: row ? { id: String(row.id), name: row.name } : null };
    },
  };
}
