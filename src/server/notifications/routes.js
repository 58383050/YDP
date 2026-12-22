// 通知域端点：只做解包、入参校验与调用，聚合归 cards.js、期限归 snooze.js。
//   GET  /api/notifications                    {runId, cards}：本次后端运行代际与活体通知卡
//   GET  /api/notifications/pending-archives   A03 集中处理入口的数据面（决定仍走 PATCH /api/accounts/:id）
//   GET  /api/notifications/binding-candidates/:id  A04 人工确认入口的数据面（决定仍走 confirm/deny）
//   GET  /api/notifications/source-reminders/:artistId  应提醒的缺失来源与下一个到期（seq 1）
//   POST /api/notifications/snooze             {artistId, platform} → {until, count}
import { randomUUID } from 'node:crypto';
import { badRequest, notFound } from '../errors.js';
import { nextSnooze, isSnoozed, dueReminders } from './snooze.js';

export function notificationFeed(cards) {
  const runId = randomUUID();
  const feed = rows => ({ runId, cards: rows });
  return {
    method: 'GET', path: '/api/notifications',
    handler: () => {
      const rows = cards();
      return rows instanceof Promise ? rows.then(feed) : feed(rows);
    },
  };
}

export function createNotificationRoutes({
  cards,
  pendingArchives,
  snoozeRepo,
  platforms,
  artistOf,
  artistNameOf,
  pendingArchiveNameOf = artistNameOf,
  accountsOf,
  candidateOf,
  sourceHref,
  clock,
  publish,
}) {
  // 每次启动装配一次：前端据此区分「同一运行内重连」与「后端已重启」（N02—N04）。

  // 来源已找到或已处理（有任何账号记录，含已归档）不制造提醒。
  function sourceReminders(artistId) {
    if (!artistOf(artistId)) throw notFound('artist_not_found');
    const found = new Set(accountsOf(artistId).map((account) => account.platform));
    const missing = platforms.filter((platform) => !found.has(platform));
    return dueReminders(missing, (platform) => snoozeRepo.get(artistId, platform), clock());
  }

  function bindingCandidate(candidateId) {
    const row = candidateOf(candidateId);
    if (!row) throw notFound('candidate_not_found');
    return {
      artistId: row.artist_id,
      artistName: artistNameOf(row.artist_id),
      platform: row.platform,
      accountUid: row.account_uid,
      displayName: row.display_name,
      evidence: row.evidence.map((item) => ({
        ...item,
        workHref: sourceHref({ platform: item.source?.toLowerCase(), sourceWorkId: item.workId?.toString() }),
      })),
      status: row.status,
    };
  }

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
    notificationFeed(cards),
    {
      method: 'GET',
      path: '/api/notifications/pending-archives',
      handler: () => ({
        items: pendingArchives().map((account) => ({
          accountId: account.id,
          artistId: account.artist_id,
          artistName: pendingArchiveNameOf(account.artist_id),
          platform: account.platform,
          accountUid: account.accountUid,
          displayName: account.display_name,
        })),
      }),
    },
    {
      method: 'GET',
      path: '/api/notifications/binding-candidates/:id',
      handler: ({ params }) => bindingCandidate(Number(params.id)),
    },
    {
      method: 'GET',
      path: '/api/notifications/source-reminders/:artistId',
      handler: ({ params }) => sourceReminders(Number(params.artistId)),
    },
    { method: 'POST', path: '/api/notifications/snooze', handler: ({ body }) => snooze(body) },
  ];
}
