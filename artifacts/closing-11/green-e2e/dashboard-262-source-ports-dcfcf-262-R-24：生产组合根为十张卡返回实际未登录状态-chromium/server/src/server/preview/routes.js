// B05 M4 预览端点（方案 §5.1；seq 691/693/694/695/703/704/705/706 的 HTTP 边界）：
//   GET  /api/preview/hd/:workId?pageKey=  raw 原始字节（200；Content-Type 实际类型、
//        Content-Length、Cache-Control: no-store——缓存唯一权威＝PV/CACHE，浏览器不得再存一份）
//        404 preview_unavailable（reason=not_found|no_source）／415 animatable_excluded／
//        502 preview_fetch_failed（outcome）／400 invalid_work
//   POST /api/preview/prefetch {workId,pageKey?} → {ok:true}：只登记内存预取，不等结果
// 无「清理缓存」端点（703）。本文件只做参数校验与响应写，取图/缓存语义全在 cache→hd。

function fail(status, payload) {
  throw Object.assign(new Error(payload.error), { status, payload });
}

function pageKeyOf(query) {
  const raw = query.get('pageKey');
  // 空串与缺省同指单页卡（不把空串当成另一页，方案观察 O-15）。
  return raw == null || raw === '' ? null : String(raw);
}

function workIdOf(value) {
  const workId = Number(value);
  if (!Number.isInteger(workId) || workId <= 0) fail(400, { error: 'invalid_work' });
  return workId;
}

export function createPreviewRoutes({ cache }) {
  return [
    {
      method: 'GET',
      path: '/api/preview/hd/:workId',
      raw: true, // 二进制正文由本处理器自写，不经 sendJson
      handler: async ({ params, query, res }) => {
        const workId = workIdOf(params.workId);
        const result = await cache.get({ workId, pageKey: pageKeyOf(query) });
        if (!result.ok) {
          if (result.reason === 'animatable_excluded') fail(415, { error: 'animatable_excluded' });
          if (result.reason === 'fetch_failed') {
            fail(502, { error: 'preview_fetch_failed', outcome: result.outcome });
          }
          // not_found（作品/页未发布）与 no_source（无本地也无可用来源）：同一对外原因码。
          fail(404, { error: 'preview_unavailable', reason: result.reason });
        }
        res.writeHead(200, {
          'Content-Type': result.contentType,
          'Content-Length': result.body.byteLength,
          'Cache-Control': 'no-store',
        });
        res.end(Buffer.from(result.body));
      },
    },
    {
      method: 'POST',
      path: '/api/preview/prefetch',
      handler: ({ body }) => {
        const workId = workIdOf(body?.workId);
        cache.prefetch({ workId, pageKey: body?.pageKey == null || body.pageKey === '' ? null : String(body.pageKey) });
        return { ok: true };
      },
    },
  ];
}
