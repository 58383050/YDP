// 通知域端点：只做解包、入参校验与调用，聚合归 cards.js、期限归 snooze.js。
//   GET  /api/notifications                    按活体事实现算的通知卡
//   GET  /api/notifications/pending-archives   A03 集中处理入口的数据面（决定仍走 PATCH /api/accounts/:id）
//   POST /api/notifications/snooze             {artistId, platform} → {until, count}
import { badRequest, notFound } from '../errors.js';
import { nextSnooze, isSnoozed } from './snooze.js';

export function createNotificationRoutes({
  cards,
  pendingArchives,
  snoozeRepo,
  platforms,
  artistOf,
  clock,
  publish,
}) {
  function snooze(body) {
    const { artistId, platform } = body ?? {};
    if (!Number.isInteger(artistId) || artistId <= 0) throw badRequest('invalid_artist_id');
    if (!platforms.includes(platform)) throw badRequest('invalid_platform');
    if (!artistOf(artistId)) throw notFound('artist_not_found');
    const row = snoozeRepo.get(artistId, platform);
    const now = clock();
    // [选择] 暂缓期内的重复提交（连点）原样返回，不推进次数；到期重显后的下一次暂缓才进下一档。
    if (isSnoozed(row, now)) return { until: row.until, count: row.count };
    const next = nextSnooze(row?.count ?? 0, now);
    snoozeRepo.upsert({ artistId, platform, ...next });
    publish({ kind: 'snooze', artistId, platform });
    return { until: next.until, count: next.count };
  }

  return [
    { method: 'GET', path: '/api/notifications', handler: () => ({ cards: cards() }) },
    {
      method: 'GET',
      path: '/api/notifications/pending-archives',
      handler: () => ({
        items: pendingArchives().map((account) => ({
          accountId: account.id,
          artistId: account.artist_id,
          platform: account.platform,
          accountUid: account.accountUid,
          displayName: account.display_name,
        })),
      }),
    },
    { method: 'POST', path: '/api/notifications/snooze', handler: ({ body }) => snooze(body) },
  ];
}
