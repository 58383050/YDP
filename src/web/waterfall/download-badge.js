// B06 M1 整改 r2-K2（R4-2 输出归属）：卡片下载徽标的唯一输出面。
// 问题＝「卡片上显示什么下载状态」。只读服务端卡片唯一下载态 downloadState（含跨站同内容
// 共享结果，repository.js:131–151 出料），不二次判定本地文件。移走本问题，徽标输出失效；
// 来源展示与三类外链在 source-display.js，不随本文件失效。

// 状态角标（seq 645/652）：deleted→「图片已删除」（GM-026），downloaded→「已下载」。
// [选择] 「已下载」文案原件未锁定，取与「图片已删除」同构的直述形态（替代：仅图标）。
export function statusBadge(card) {
  if (card?.downloadState === 'deleted') return { label: '图片已删除', kind: 'deleted' };
  if (card?.downloadState === 'downloaded') return { label: '已下载', kind: 'downloaded' };
  return null;
}
