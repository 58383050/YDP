// B06 M3 封面 HTTP 路由边界（seq 740–750）：
//   GET  /api/cover/:workId?pageKey=  200 字节 + Cache-Control: no-store / 404 cover_unavailable
//        localOnly=1：只读既有缓存，未命中即 404，不生成、不远程取图（503）
//   POST /api/cover/purge-artist      { artistId } → 204（无全站清空入口，743）
//   POST /api/cover/schedule          { visible, imminent, rest, viewId? } → { scheduled }（746/750）
function fail(status, payload) {
  throw Object.assign(new Error(payload.error), { status, payload });
}

function workIdOf(value) {
  const workId = Number(value);
  if (!Number.isInteger(workId) || workId <= 0) fail(400, { error: 'invalid_work' });
  return workId;
}

function pageKeyOf(query) {
  const raw = query.get('pageKey');
  return raw == null || raw === '' ? null : String(raw);
}

// G-CAND-553：缩略图与样本图来自两路显示资源；未知值明确拒绝，不静默回退。
function variantValue(raw) {
  if (raw == null || raw === '' || raw === 'sample') return 'sample';
  if (raw === 'thumb') return 'thumb';
  fail(400, { error: 'invalid_variant' });
}

function variantOf(query) {
  return variantValue(query.get('variant'));
}

export function createCoverRoutes({ generator, viewItemsOf, cache, publishedPage }) {
  // 同一 viewId 只在初开/重开时展开全视图未加载页；普通滚动不重复触发全量恢复（F01）。
  const expandedViews = new Set();

  return [
    {
      method: 'GET',
      path: '/api/cover/:workId',
      raw: true,
      handler: async ({ req, params, query, res }) => {
        const workId = workIdOf(params.workId);
        const pageKey = pageKeyOf(query);
        const variant = variantOf(query);
        if (publishedPage && !publishedPage(workId, pageKey, { admitted: true, checkOnly: true })) {
          fail(404, { error: 'cover_unavailable' });
        }
        const result = query.get('localOnly') === '1'
          ? await cache.read(workId, pageKey, variant)
          : await generator.getCover({ workId, pageKey, variant });
        if (!result || result.ok === false) fail(404, { error: result?.reason ?? 'cover_unavailable' });
        const etag = result.revision ? `"${result.revision}"` : null;
        if (etag && req?.headers?.['if-none-match'] === etag) {
          res.writeHead(304, { ETag: etag, 'Cache-Control': 'no-store' });
          res.end();
          return;
        }
        res.writeHead(200, {
          'Content-Type': result.contentType,
          'Content-Length': result.bytes.byteLength,
          'Cache-Control': 'no-store',
          ...(etag && { ETag: etag }),
        });
        res.end(result.bytes);
      },
    },
    {
      method: 'POST',
      path: '/api/cover/purge-artist',
      raw: true,
      handler: ({ body, res }) => {
        const artistId = Number(body?.artistId);
        if (!Number.isInteger(artistId) || artistId <= 0) fail(400, { error: 'invalid_artist' });
        generator.purgeArtist(artistId);
        res.writeHead(204);
        res.end();
      },
    },
    {
      method: 'POST',
      path: '/api/cover/schedule',
      handler: ({ body }) => {
        if (body == null || typeof body !== 'object') fail(400, { error: 'invalid_schedule' });
        const rest = Array.isArray(body.rest) ? [...body.rest] : [];
        if (typeof body.viewId === 'string' && body.viewId !== '' && !expandedViews.has(body.viewId)) {
          expandedViews.add(body.viewId);
          if (expandedViews.size > 16) expandedViews.delete(expandedViews.keys().next().value);
          for (const card of viewItemsOf(body.viewId)) {
            if (card.localOriginal) continue;
            rest.push({ workId: card.workId, pageKey: card.pageKey ?? null });
          }
        }
        return generator.schedule({
          visible: Array.isArray(body.visible) ? body.visible : [],
          imminent: Array.isArray(body.imminent) ? body.imminent : [],
          rest,
          variant: variantValue(body.variant),
        });
      },
    },
  ];
}
