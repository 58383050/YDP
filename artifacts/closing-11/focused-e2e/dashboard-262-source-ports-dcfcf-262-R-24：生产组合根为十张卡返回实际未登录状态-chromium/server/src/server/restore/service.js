// 手动补回下载（seq 796/797/799/809）：只有用户勾选并提交的身份才入队，且必须命中当次无本地文件清单。
// 每条身份逐条推导档位与 .rot 角度后走既有下载入口（同一队列、同一无限重试，无「失败不再重试」选项）；
// 同批所有已受理成员（新建、复用在办、来源等待）统一持久化登记到批次成员表，全批结算后才集中展示待确认图片（799）。
import { badRequest } from '../errors.js';
import { DOWNLOAD_TIERS } from '../../shared/download-tiers.js';

const keyOf = (workId, pageKey) => `${workId}#${pageKey ?? ''}`;

// 档位＝历史文件所在的 <画师>/<档位数字>/ 子目录（REQ-D019）；无历史或不在档位子目录＝不带档位。
function tierOfRelPath(relPath) {
  const parts = String(relPath ?? '').split('/');
  const tier = parts.length === 3 ? Number(parts[1]) : null;
  return DOWNLOAD_TIERS.includes(tier) ? tier : null;
}

export function createRestoreService({ missingCards, requestCard, rotationAngleOf, batchTracker }) {
  return {
    async download(items) {
      if (!Array.isArray(items) || items.length === 0) throw badRequest('invalid_restore_items');
      const byKey = new Map(missingCards().map((card) => [keyOf(card.workId, card.pageKey), card]));
      const picked = items.map((item) => {
        const card = byKey.get(keyOf(item?.workId, item?.pageKey === '' ? null : item?.pageKey));
        if (!card) throw badRequest('unknown_restore_item');
        return card;
      });
      const batchId = batchTracker.beginBatch(picked);
      const results = [];
      try {
        for (const card of picked) {
          const identity = { workId: card.workId, pageKey: card.pageKey };
          try {
            const result = await requestCard({
              ...identity,
              tier: tierOfRelPath(card.relPath),
              angle: card.relPath ? rotationAngleOf(card.relPath) : 0,
            });
            const taskId = result.task?.id ?? null;
            if (result.accepted && result.reason !== 'local_complete') {
              batchTracker.addBatchMember(batchId, { ...identity, taskId });
            }
            results.push({ ...identity, created: result.created, reason: result.reason ?? null, taskId });
          } catch (err) {
            if (err.status !== 400) throw err;
            results.push({ ...identity, created: false, reason: err.message, taskId: null });
          }
        }
      } finally {
        batchTracker.endBatch(batchId);
      }
      return { items: results };
    },
  };
}
