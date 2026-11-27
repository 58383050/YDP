// 补回域 HTTP 边界（seq 795—809/1035）：
//   GET  /api/restore/missing                无本地文件清单（只读事实，不启动下载）
//   POST /api/restore/download               { items:[{workId,pageKey}] } 复合身份手动补回
//   GET  /api/restore/pending                待确认清单（批次完成后集中出料）
//   GET  /api/restore/pending/:id/content    待确认候选内容字节/安全文本预览
//   POST /api/restore/pending/:id/{confirm|discard|retry}
import { badRequest } from '../errors.js';

function idOf(params) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('invalid_pending_id');
  return id;
}

const identityKey = ({ workId, pageKey }) => `${workId}#${pageKey ?? ''}`;

export function createRestoreRoutes({
  missing,
  service,
  pending,
  artistNameOf = () => null,
  thumbnailAvailableOf = () => false,
  assertSaveOpen = () => {},
}) {
  // 503：清单事实之上补卡片展示字段（画师名、是否已有缓存封面）；二者不参与缺图判定。
  function missingItems() {
    const artistIdOf = new Map(missing.cards().map((card) => [identityKey(card), card.artistId]));
    return missing.items().map((item) => ({
      ...item,
      artistName: artistNameOf(artistIdOf.get(identityKey(item))),
      thumbnailAvailable: thumbnailAvailableOf(item),
    }));
  }

  return [
    { method: 'GET', path: '/api/restore/missing', handler: () => ({ items: missingItems() }) },
    { method: 'POST', path: '/api/restore/download', handler: ({ body }) => service.download(body?.items) },
    { method: 'GET', path: '/api/restore/pending', handler: () => ({ items: pending.list() }) },
    {
      method: 'GET',
      path: '/api/restore/pending/:id/content',
      raw: true,
      handler: ({ params, res }) => {
        const result = pending.content(idOf(params));
        res.writeHead(200, {
          'Content-Type': result.contentType,
          'Content-Length': result.bytes.byteLength,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(result.bytes);
      },
    },
    {
      method: 'POST',
      path: '/api/restore/pending/:id/confirm',
      handler: ({ params }) => {
        assertSaveOpen(); // 确认即写入正式图库：迁移持有闸门时拒绝，候选原样保留。
        return pending.confirm(idOf(params));
      },
    },
    {
      method: 'POST',
      path: '/api/restore/pending/:id/discard',
      handler: ({ params }) => {
        pending.discard(idOf(params));
        return { discarded: true };
      },
    },
    {
      method: 'POST',
      path: '/api/restore/pending/:id/retry',
      handler: async ({ params }) => {
        const result = await pending.retry(idOf(params));
        return { created: result.created, reason: result.reason ?? null };
      },
    },
  ];
}
