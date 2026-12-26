// B05 waterfall 域端点（方案 §3.1：端点表 §5.1 ＋ 域内装配拆分）：
//   GET  /api/waterfall         首次加载建立冻结视图（只新建浏览文档；G121/G119：未知如实标 false）
//   GET  /api/waterfall/page    目标逻辑页定位（超界归真正末页；页码与画面原子提交，G121）
//   POST /api/waterfall/refresh 按当前已合法发布＋筛选重建一致性快照、原子切换（G122；不触发查新），
//                               只替换发起刷新的那个浏览文档（文档缺失/过期＝409 stale_view）
//   POST /api/waterfall/reveal  资源管理器定位已下载原文件（696/24；spawn 数组参数）
//   GET  /api/waterfall/tag-cn  标签中文映射只读表（seq 41/51/1040，B05-R3；装配时读入一次）
// B05 M4（方案 §4.2）：repository/view 的装配下沉 waterfall/domain.js（预览路由共用同一实例），
// 本文件只取现成域与 reveal；标签表随端点在此读一次——坏数据启动即失败，读面不再解析文件。
// similarity/round 随 M5（§9）——不预置无承载的公开面（第 4 项）。

import fs from 'node:fs';

const TAG_CN_FILE = new URL('../tag-cn.json', import.meta.url);

function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

export function createWaterfallRoutes({ domain, reveal, drive = null, cardStatesOf, publishPanel = null }) {
  const { view } = domain;
  const tagCn = JSON.parse(fs.readFileSync(TAG_CN_FILE, 'utf8')); // 装配一次；坏数据立即抛错
  return [
    {
      method: 'GET',
      path: '/api/waterfall',
      handler: ({ query }) => {
        if (drive) drive.onEntry();
        const rawArtist = query.get('artistId');
        const artistId = rawArtist == null ? null : Number(rawArtist);
        if (artistId != null && (!Number.isInteger(artistId) || artistId <= 0)) fail(400, 'invalid_artist');
        // 479 独立社团作品视图：精确正整数 ID；与 artistId 互斥（同时给出＝请求不明确）。
        const rawSociety = query.get('societyId');
        const societyId = rawSociety == null ? null : Number(rawSociety);
        if (societyId != null && (!Number.isInteger(societyId) || societyId <= 0)) fail(400, 'invalid_society');
        if (societyId != null && artistId != null) fail(400, 'ambiguous_scope');
        const newSiteOnly = query.get('newSiteOnly') === '1' || query.get('newSiteOnly') === 'true';
        const rawPage = query.get('page');
        const page = rawPage == null ? null : Number(rawPage);
        if (page != null && (!Number.isInteger(page) || page < 1)) fail(400, 'invalid_page');
        return view.buildView({
          strict: query.get('strict'),
          anchorWorkId: query.get('anchorWorkId') == null ? null : Number(query.get('anchorWorkId')),
          artistId,
          societyId,
          newSiteOnly,
          page,
        });
      },
    },
    {
      method: 'GET',
      path: '/api/waterfall/page',
      handler: ({ query }) => {
        const viewId = query.get('viewId');
        const version = Number(query.get('version'));
        const page = Number(query.get('page'));
        if (viewId == null || !Number.isInteger(version) || !Number.isInteger(page)) {
          fail(400, 'invalid_seek');
        }
        const result = view.seekPage({ viewId, version, page });
        if (!result.ok) fail(409, result.reason); // 失败保留旧页并给原因（G121/G122）
        return result;
      },
    },
    {
      method: 'POST',
      path: '/api/waterfall/refresh',
      handler: async ({ body }) => {
        // 刷新必须指出所属浏览文档（协议入口的唯一判据；缺省＝GET 首次加载的语义，不适用于刷新）。
        // 缺失与「文档不存在」同一原因码：不静默新建文档——否则调用方被悄悄挪到另一份快照，
        // 还占掉文档配额。文档真假只由 store 判，本层不重复查。
        if (body?.viewId == null) fail(409, 'stale_view');
        const newSiteOnly = body?.newSiteOnly === true || body?.newSiteOnly === '1' || body?.newSiteOnly === 1;
        const result = await view.buildView({
          strict: body?.strict ?? null,
          anchorWorkId: body?.anchorWorkId == null ? null : Number(body.anchorWorkId),
          viewId: String(body.viewId),
          artistId: body?.artistId == null ? null : Number(body.artistId),
          societyId: body?.societyId == null ? null : Number(body.societyId),
          newSiteOnly,
        });
        if (!result) fail(409, 'stale_view'); // 文档已过期：如实拒绝，客户端保留旧页面并给原因
        return result;
      },
    },
    {
      method: 'POST',
      path: '/api/waterfall/reveal',
      handler: ({ body }) => {
        const workId = Number(body?.workId);
        if (!Number.isInteger(workId) || workId <= 0) fail(400, 'invalid_work');
        // 页级身份（seq 646）：缺省 null＝单页卡；下发的值不做猜测，匹配不到即 404。
        const pageKey = body?.pageKey == null ? null : String(body.pageKey);
        const target = view.locateRevealTarget(workId, pageKey);
        if (!target) fail(404, 'local_file_not_found'); // 未下载/该页未登记：如实报，不猜路径
        return reveal.revealByRelPath(target.relPath);
      },
    },
    {
      method: 'POST',
      path: '/api/waterfall/download-states',
      handler: ({ body }) => {
        const items = Array.isArray(body?.items) ? body.items : [];
        const taskStates = cardStatesOf?.(items) ?? new Map();
        const artistIds = [...new Set(items.map((i) => Number(i?.artistId)).filter((id) => Number.isInteger(id) && id > 0))];
        const workIds = new Set(items.map(i => Number(i?.workId)));
        let inventory;
        const snapshot = load => inventory ??= load();
        const byKey = new Map();
        for (const artistId of artistIds) {
          for (const card of domain.repository.cardsOf(artistId, { workIds, snapshot })) {
            const key = `${card.workId}#${card.pageKey ?? ''}`;
            byKey.set(key, {
              workId: card.workId,
              pageKey: card.pageKey ?? null,
              relPath: card.relPath,
              present: card.present,
              owned: card.owned,
              downloadState: card.downloadState,
              taskState: taskStates.get(key) ?? null,
              rotAngle: card.rotAngle,
            });
          }
        }
        return {
          states: items
            .map((i) => byKey.get(`${Number(i?.workId)}#${i?.pageKey == null || i?.pageKey === '' ? '' : String(i.pageKey)}`))
            .filter(Boolean),
        };
      },
    },
    {
      // B05-R3：标签中文映射只读表（唯一数据源＝仓内 tag-cn.json，已登记 SOURCE_RECORD）。
      method: 'GET',
      path: '/api/waterfall/tag-cn',
      handler: () => tagCn,
    },
    {
      method: 'GET',
      path: '/api/waterfall/similarity/round',
      handler: ({ query }) => {
        const artistId = Number(query.get('artistId'));
        if (!Number.isInteger(artistId) || artistId <= 0) fail(400, 'invalid_artist');
        const roundId = query.get('roundId');
        const similarity = domain.similarity;
        if (!similarity) fail(503, 'similarity_unavailable');
        if (roundId != null) {
          const fact = similarity.getRoundById({ roundId: Number(roundId), artistId });
          if (!fact) fail(404, 'round_not_found');
          return fact;
        }
        return similarity.getLatestRound(artistId) ?? null;
      },
    },
    {
      // B05 M5 §2.3：跨断线按 completedSeq 补取未读完成轮（F-05 唯一读面；缺省时只返基线不回放历史）。
      method: 'GET',
      path: '/api/waterfall/similarity/rounds',
      handler: ({ query }) => {
        const artistId = Number(query.get('artistId'));
        if (!Number.isInteger(artistId) || artistId <= 0) fail(400, 'invalid_artist');
        const similarity = domain.similarity;
        if (!similarity) fail(503, 'similarity_unavailable');
        const afterRaw = query.get('afterCompletedSeq');
        const after = afterRaw == null ? null : Number(afterRaw);
        if (after != null && (!Number.isInteger(after) || after < 0)) fail(400, 'invalid_after');
        const limitRaw = query.get('limit');
        const limit = limitRaw == null ? 20 : Number(limitRaw);
        if (!Number.isInteger(limit) || limit < 1 || limit > 50) fail(400, 'invalid_limit');
        return similarity.listCompletedRoundsAfter(artistId, { afterCompletedSeq: after, limit });
      },
    },
    {
      method: 'POST',
      path: '/api/waterfall/new-site/ack',
      handler: ({ body }) => {
        const rawIds = Array.isArray(body?.artistIds) ? body.artistIds : [];
        const artistIds = rawIds.map(Number);
        if (artistIds.length === 0 || artistIds.some((id) => !Number.isInteger(id) || id <= 0)) {
          fail(400, 'invalid_artist');
        }
        const upToReleasedAt = Number(body?.upToReleasedAt);
        if (!Number.isFinite(upToReleasedAt) || upToReleasedAt <= 0) {
          fail(400, 'invalid_watermark');
        }
        domain.newSiteAck.advanceAck({ artistIds, upToReleasedAt });
        publishPanel?.({ kind: 'new-site-ack', artistIds, upToReleasedAt });
        return { ok: true, artistIds, upToReleasedAt: Math.trunc(upToReleasedAt) };
      },
    },
  ];
}
