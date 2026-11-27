// Moebooru 家族适配器（Yande.re；Konachan 复用同一端点与正文协议——§11 行 9「同端点同解析器」，
// 单一解析实现，konachan.js 经本文件构造 .com 客户端，禁止第二套解析）。
// 协议（§11 行 7）：GET /post.json?tags=&pid=&limit= → 作品（id/md5/file_url/tags/width/height/source）；
//                   GET /artist.json?name= → 画师；GET /tag.json?name= → 标签。
// 取数一律经 http-get（唯一出网点）；故障与解析共用同一结果与同一分类（failure.outcomeFromResponse）。
// baseUrl 注入（组合根/refresh 自 source_adapter.target_domain 提供）；Y 域名只允许 yande.re。

import { httpGet } from '../http-get.js';
import { outcomeFromResponse } from '../failure.js';

// 原站「实际上传日期」的单位与转换，适配器输出侧单点定义（方案 §2.4「唯一权威」；观察项
// B05-N7 定名 toPostedAtMs、B05-N1 实际路径 platform/adapters/*）：
//   - Moebooru /post.json created_at：秒级 Unix 整数（unit='seconds'）；
//   - Danbooru /posts.json created_at、Pixiv /ajax/illust/:id createDate|uploadDate：
//     ISO 8601 字符串（unit='iso'）。
// 统一归一为毫秒 epoch INTEGER 写入 work_source.posted_at（016）；与 work.created_at 同单位，
// 但两者是「来源上传日期」与「本地入库时间」两个不同事实，不互相冒充（GM-018/GM-020）。
// 缺失/无法解析一律返回 null：绝不回退到 created_at（入库时间）或本地时钟。
// 宿主说明（R03）：原独立文件 posted-at.js 折回本文件——danbooru.js 沿 konachan.js 同型
//（§11 行 9「同端点同解析器、解析复用 yandere.js 单一实现」）从本文件导入，方案内适配器
// 增量文件不新增路径，单一权威不复制。
export function toPostedAtMs(raw, unit) {
  if (raw == null || raw === '') return null;
  if (unit === 'seconds') {
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.trunc(n * 1000) : null;
  }
  const parsed = Date.parse(String(raw));
  return Number.isFinite(parsed) ? parsed : null;
}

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
          // 1066：站点自带同尺寸 JPEG 版本（L6310—L6347 冻结件字段），供下载域选小版。
          fileSize: p.file_size ?? null,
          variants: [
            {
              type: 'jpeg',
              url: p.jpeg_url ?? null,
              size: p.jpeg_file_size ?? null,
              width: p.jpeg_width ?? null,
              height: p.jpeg_height ?? null,
            },
          ].filter((v) => v.url),
          // 原站上传日期（GM-018 排序键事实）：Moebooru created_at 为秒级 Unix，单位转换只在
          // 适配器输出侧单点定义（本文件 toPostedAtMs，观察项 B05-N7）；缺失/无法解析为 null。
          postedAt: toPostedAtMs(p.created_at, 'seconds'),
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
