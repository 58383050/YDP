// Moebooru 家族适配器（Yande.re；Konachan 复用同一端点与正文协议——§11 行 9「同端点同解析器」，
// 单一解析实现，konachan.js 经本文件构造 .com 客户端，禁止第二套解析）。
// 协议（§11 行 7）：GET /post.json?tags=&pid=&limit= → 作品（id/md5/file_url/tags/width/height/source）；
//                   GET /artist.json?name= → 画师；GET /tag.json?name= → 标签。
// 取数一律经 http-get（唯一出网点）；故障与解析共用同一结果与同一分类（failure.outcomeFromResponse）。
// baseUrl 注入（组合根/refresh 自 source_adapter.target_domain 提供）；Y 域名只允许 yande.re。

import { httpGet } from '../http-get.js';
import { outcomeFromResponse } from '../failure.js';

export const YANDE_ORIGIN = 'https://yande.re';

// tags: 'tag1 tag2' 空格分隔；pid：起始帖 id；limit：条数。
export function createMoebooruClient({ origin, headers }) {
  async function getJson(path) {
    const res = await httpGet(`${origin}${path}`, { timeoutMs: 10000, headers });
    const outcome = outcomeFromResponse(res);
    if (outcome !== 'ok') return { ok: false, outcome, records: [] };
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
    // 作品列表：返回 { ok, outcome, works }；works 字段与响应一一对应（行 7）。
    async fetchPosts({ tags, pid, limit = 20 } = {}) {
      const q = new URLSearchParams();
      if (tags) q.set('tags', tags);
      if (pid != null) q.set('pid', String(pid));
      q.set('limit', String(limit));
      const res = await getJson(`/post.json?${q}`);
      if (!res.ok) return { ok: false, outcome: res.outcome, works: [] };
      const list = Array.isArray(res.body) ? res.body : [];
      return {
        ok: true,
        outcome: res.outcome,
        works: list.map((p) => ({
          sourcePid: String(p.id),
          contentKey: p.md5 ?? null,
          originUrl: p.source ?? null, // 原生 source 原文（含 _pN 页形态，不转写；§2.2(b)）
          tags: typeof p.tags === 'string' ? p.tags.split(/\s+/).filter(Boolean) : p.tags ?? [],
          width: p.width ?? null,
          height: p.height ?? null,
          fileUrl: p.file_url ?? null,
        })),
      };
    },
    // 画师（名称维取数面）
    async fetchArtist(name) {
      const res = await getJson(`/artist.json?name=${encodeURIComponent(name)}`);
      if (!res.ok) return { ok: false, outcome: res.outcome, artist: null };
      const row = Array.isArray(res.body) ? res.body[0] : res.body;
      return { ok: true, outcome: res.outcome, artist: row ? { id: String(row.id), name: row.name } : null };
    },
    // 标签（标签维取数面）
    async fetchTag(name) {
      const res = await getJson(`/tag.json?name=${encodeURIComponent(name)}`);
      if (!res.ok) return { ok: false, outcome: res.outcome, tag: null };
      const row = Array.isArray(res.body) ? res.body[0] : res.body;
      return { ok: true, outcome: res.outcome, tag: row ? { id: String(row.id), name: row.name, count: row.count ?? null } : null };
    },
  };
}
