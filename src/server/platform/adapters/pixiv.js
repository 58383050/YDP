// Pixiv 适配器（§11 行 5 目录与新鲜性取数面）：真实 ajax 协议——
// GET /ajax/user/:uid/profile/all → { body: { illustIds: [...] } }（作品目录）；
// GET /ajax/user/:uid/profile → { body: { ... 画师元数据 } }；
// GET /ajax/illust/:id → { body: { id, userId, tags: { tags: [{ tag }] }, ... } }（元数据，604/609）；
// GET /ajax/illust/:id/pages → { body: [{ urls: { original }, width, height }] }（页，§2.2(b) P 权威页号）。
// 会话 Cookie 由调用方从 sessions 组装后经 options.headers 传入（通道不读凭据存储）；
// 过期响应（x-requires-login / 403）按统一分类返回，由消费方（refresh）交 login.markSessionInvalid 处理；
// 429 的 Retry-After 原样随观察结果携带（秒），由消费方交端口池登记 GM-196 冷却（不在此判定）。
// egress 由调用方传入（refresh/记录获取面经端口池选定口；缺省直连）。

import { httpGet } from '../http-get.js';
import { outcomeFromResponse } from '../failure.js';

const PIXIV_ORIGIN = 'https://www.pixiv.net';
const DISALLOWED_COVER_URL_RE = /(?:thumb_mini|square1200|custom-thumb)/i;

// 2026-11-26 硬要求：P 站封面必须保持原图比例（优先 urls.small 即 c/540x540_70/img-master/..._master1200.jpg，
// 回退 regular → original，绝不使用 square1200 / thumb_mini / custom-thumb 1:1 裁切图）。
function pickProportionalCoverUrl(urls) {
  if (!urls || typeof urls !== 'object') return null;
  for (const candidate of [urls.small, urls.regular, urls.original]) {
    if (typeof candidate === 'string' && candidate !== '' && !DISALLOWED_COVER_URL_RE.test(candidate)) {
      return candidate;
    }
  }
  return null;
}

export function createPixivClient({ origin = PIXIV_ORIGIN, headers } = {}) {
  async function getJson(path, { cookies, egress } = {}) {
    const res = await httpGet(`${origin}${path}`, {
      timeoutMs: 10000,
      headers: cookies ? { ...headers, cookie: cookies } : headers,
      egress,
    });
    const outcome = outcomeFromResponse(res);
    if (outcome !== 'ok') {
      return { ok: false, outcome, retryAfter: res.headers.retryAfter || null };
    }
    try {
      return { ok: true, outcome, body: JSON.parse(res.body).body };
    } catch {
      return { ok: false, outcome: 'read_failed' };
    }
  }

  return {
    origin,
    // 作品目录（90/594 补扫取数面）：返回 illustId 列表。
    async fetchProfileAll(uid, { cookies, egress } = {}) {
      const res = await getJson(`/ajax/user/${uid}/profile/all`, { cookies, egress });
      if (!res.ok) return { ok: false, outcome: res.outcome, retryAfter: res.retryAfter, illustIds: [] };
      const ids = Array.isArray(res.body?.illustIds) ? res.body.illustIds.map(String) : [];
      return { ok: true, outcome: res.outcome, illustIds: ids };
    },
    // 画师元数据（GET /ajax/user/:uid/profile，§11 行 5）——其消费面（画师元数据域）接线时落此方法
    //（第 4 项：无调用方不预置；本批 refresh 新鲜性核验只取作品目录 profile/all）。
    // 单图元数据（604/609 再访问覆盖的取数面）。
    async fetchIllust(illustId, { cookies, egress } = {}) {
      const res = await getJson(`/ajax/illust/${illustId}`, { cookies, egress });
      if (!res.ok) return { ok: false, outcome: res.outcome, illust: null };
      const b = res.body ?? {};
      return {
        ok: true,
        outcome: res.outcome,
        illust: {
          sourcePid: String(b.id ?? illustId),
          sourceWorkId: String(b.userId ?? ''),
          tags: Array.isArray(b.tags?.tags) ? b.tags.tags.map((t) => t.tag).filter(Boolean) : [],
        },
      };
    },
    // 页列表（§2.2(b)：P 取 pages 响应逐页建行，page_key=p0…pN-1）。
    async fetchIllustPages(illustId, { cookies, egress } = {}) {
      const res = await getJson(`/ajax/illust/${illustId}/pages`, { cookies, egress });
      if (!res.ok) return { ok: false, outcome: res.outcome, retryAfter: res.retryAfter, pages: [] };
      const list = Array.isArray(res.body) ? res.body : [];
      return {
        ok: true,
        outcome: res.outcome,
        pages: list.map((p) => ({
          originUrl: p.urls?.original ?? null,
          coverUrl: pickProportionalCoverUrl(p.urls),
          width: p.width ?? null,
          height: p.height ?? null,
        })),
      };
    },
  };
}
