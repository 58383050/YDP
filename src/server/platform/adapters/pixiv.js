// Pixiv 适配器（§11 行 5 目录与新鲜性取数面）：真实 ajax 协议——
// GET /ajax/user/:uid/profile/all → 插画、漫画 PID 索引或 illustIds 列表（作品目录）；
// GET /ajax/user/:uid/profile → { body: { ... 画师元数据 } }；
// GET /ajax/illust/:id → { body: { id, userId, tags: { tags: [{ tag }] }, ... } }（元数据，604/609）；
// GET /ajax/illust/:id/pages → { body: [{ urls: { original }, width, height }] }（页，§2.2(b) P 权威页号）。
// 会话 Cookie 由调用方从 sessions 组装后经 options.headers 传入（通道不读凭据存储）；
// 过期响应（x-requires-login / 403）按统一分类返回，由消费方（refresh）交 login.markSessionInvalid 处理；
// 429 的 Retry-After 原样随观察结果携带（秒），由消费方交端口池登记 GM-196 冷却（不在此判定）。
// egress 由调用方传入（refresh/记录获取面经端口池选定口；缺省直连）。

import { externalLinksOfHtml, recordUrlsOf } from '../artist-record-links.js';
import { galleryGet } from '../http-get.js';
import { pixivRequestHeaders } from '../pixiv-request-headers.js';
import { pixivUserVerdict } from '../pixiv-user-verdict.js';
import { outcomeFromResponse } from '../failure.js';
import { toPostedAtMs } from './yandere.js';

const PIXIV_ORIGIN = 'https://www.pixiv.net';
const DISALLOWED_COVER_URL_RE = /(?:thumb_mini|square1200|custom-thumb)/i;

// 空目录是有效结果，缺失或损坏的目录不能替换上次成功的查新基线。
function profileIds(body) {
  const indices = [body?.illusts, body?.manga].filter(index => index !== undefined);
  if (indices.some(index => !index || typeof index !== 'object' || (Array.isArray(index) && index.length))) {
    return null;
  }
  const list = body?.illustIds;
  if (list === undefined ? !indices.length : !Array.isArray(list)) return null;
  const ids = new Set();
  for (const group of [list ?? [], ...indices.map(Object.keys)]) {
    for (const id of group) {
      if (typeof id !== 'string' && !Number.isSafeInteger(id)) return null;
      if (!/^[1-9]\d*$/.test(id)) return null;
      ids.add(String(id));
    }
  }
  return [...ids];
}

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

export function createPixivClient({ origin = PIXIV_ORIGIN, headers, gallery, request = galleryGet } = {}) {
  async function getJson(path, { cookies, egress } = {}) {
    const res = await request(`${origin}${path}`, {
      timeoutMs: 10000,
      headers: pixivRequestHeaders(origin, cookies, headers),
      egress,
    });
    const outcome = outcomeFromResponse(res);
    // R-07：非请求端点的正文不是本站证据（含 404 专属缺失正文），一律丢弃，只留故障类别。
    if (outcome === 'wrong_endpoint') {
      return {
        ok: false, outcome, status: res.status, retryAfter: null, body: null, error: null, message: null, headers: res.headers,
      };
    }
    let parsed = null;
    try {
      parsed = res.body ? JSON.parse(res.body) : null;
    } catch {
      parsed = null;
    }
    if (outcome !== 'ok') {
      // 404 的站点专属正文仍需交给判定方（P 查无画师是 404 + error:true + 专属 message）。
      return {
        ok: false,
        outcome,
        status: res.status,
        retryAfter: res.headers.retryAfter || null,
        body: parsed?.body,
        error: parsed?.error,
        message: parsed?.message,
        headers: res.headers,
      };
    }
    if (parsed === null) {
      return { ok: false, outcome: 'read_failed', status: res.status };
    }
    return {
      ok: true,
      outcome,
      status: res.status,
      body: parsed?.body,
      error: parsed?.error,
      message: parsed?.message,
      headers: res.headers,
    };
  }

  return {
    origin,
    // 作品目录（90/594 补扫取数面）：返回 illustId 列表。
    async fetchProfileAll(uid, { cookies, egress } = {}) {
      if (gallery && !cookies) return gallery(uid, egress);
      const res = await getJson(`/ajax/user/${uid}/profile/all`, { cookies, egress });
      if (!res.ok) return { ok: false, outcome: res.outcome, retryAfter: res.retryAfter, illustIds: [] };
      const ids = res.error === true ? null : profileIds(res.body);
      if (!ids) return { ok: false, outcome: 'read_failed', illustIds: [] };
      return { ok: true, outcome: res.outcome, illustIds: ids };
    },
    // 画师元数据（GET /ajax/user/:uid/profile，§11 行 5）——其消费面（画师元数据域）接线时落此方法
    //（第 4 项：无调用方不预置；本批 refresh 新鲜性核验只取作品目录 profile/all）。
    // 单图元数据（604/609 再访问覆盖的取数面）。
    async fetchIllust(illustId, { cookies, egress } = {}) {
      const res = await getJson(`/ajax/illust/${illustId}`, { cookies, egress });
      if (!res.ok) return { ok: false, outcome: res.outcome, retryAfter: res.retryAfter, illust: null };
      const b = res.body;
      if (res.error === true || b?.id == null || String(b.id) !== String(illustId)) {
        return { ok: false, outcome: 'identity_mismatch', illust: null };
      }
      const tags = b.tags?.tags;
      const typed = Array.isArray(tags) ? tags.filter(t => t.tag && typeof t.type === 'string' && t.type) : [];
      return {
        ok: true,
        outcome: res.outcome,
        illust: {
          sourcePid: String(b.id),
          postedAt: toPostedAtMs(b.uploadDate ?? b.createDate, 'iso'),
          pageCount: b.pageCount,
          sourceWorkId: String(b.userId ?? ''),
          artistName: String(b.userName ?? ''),
          ...(b.illustType !== undefined ? { illustType: b.illustType } : {}),
          ...(Array.isArray(tags) ? { tags: tags.map(t => t.tag).filter(Boolean) } : {}),
          ...(typed.length ? { tagTypes: Object.fromEntries(typed.map(t => [t.tag, t.type])) } : {}),
        },
      };
    },
    // R-07：画师存在性只认 /ajax/user/<uid>?full=1；body.userId 精确匹配，专属 404 正文判查无。
    async fetchUser(uid, { cookies, egress } = {}) {
      const res = await getJson(`/ajax/user/${encodeURIComponent(uid)}?full=1`, { cookies, egress });
      if (res.outcome === 'http_429') {
        return { ok: false, outcome: res.outcome, retryAfter: res.retryAfter, user: null };
      }
      if (res.status === 0 || res.outcome === 'read_failed') {
        return { ok: false, outcome: res.outcome, user: null };
      }
      const verdict = pixivUserVerdict({
        uid,
        status: res.status,
        error: res.error,
        message: res.message,
        userId: res.body?.userId,
        body: res.body,
        headers: res.headers,
      });
      if (verdict.verdict === 'present') {
        const { webpage, social, comment, commentHtml } = res.body;
        const urls = recordUrlsOf([webpage, ...Object.values(social ?? {}),
          ...externalLinksOfHtml(commentHtml), ...(comment?.match?.(/https?:\/\/[^\s<>"']+/gi) ?? [])]);
        return {
          ok: true,
          outcome: res.outcome,
          user: { uid: String(uid), name: String(res.body?.name ?? ''), ...(urls.length && { urls }) },
        };
      }
      if (verdict.reason === 'pixiv_missing_user') return { ok: false, outcome: 'user_missing', user: null };
      if (verdict.reason === 'challenge') return { ok: false, outcome: 'http_403', user: null };
      return { ok: false, outcome: res.ok ? 'identity_mismatch' : res.outcome, user: null };
    },
    // 页列表（§2.2(b)：P 取 pages 响应逐页建行，page_key=p0…pN-1）。
    async fetchIllustPages(illustId, { cookies, egress } = {}) {
      const res = await getJson(`/ajax/illust/${illustId}/pages`, { cookies, egress });
      if (!res.ok) return { ok: false, outcome: res.outcome, retryAfter: res.retryAfter, pages: [] };
      if (res.error === true || !Array.isArray(res.body)) {
        return { ok: false, outcome: 'read_failed', pages: [] };
      }
      const list = res.body;
      return {
        ok: true,
        outcome: res.outcome,
        pages: list.map((p) => ({
          originUrl: p?.urls?.original ?? null,
          coverUrl: pickProportionalCoverUrl(p?.urls),
          width: p?.width ?? null,
          height: p?.height ?? null,
        })),
      };
    },
  };
}
