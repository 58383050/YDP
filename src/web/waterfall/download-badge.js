// B06 M1 整改 r2-K2（R4-2 输出归属）：卡片下载徽标的唯一输出面。
// 问题＝「卡片上显示什么下载状态」。只读服务端卡片唯一下载态 downloadState（含跨站同内容
// 共享结果，repository.js:131–151 出料），不二次判定本地文件。移走本问题，徽标输出失效；
// 来源展示与三类外链在 source-display.js，不随本文件失效。

// 状态角标（seq 645/652/R-16）：本地成功→「已保存」，任务在办→入队中/排队中/下载中。
// 失败→「失败」；已删→「图片已删除」（GM-026）。颜色由 data-status 在卡片样式取 tokens。
const TASK_BADGE = Object.freeze({
  waiting: { label: '入队中', kind: 'waiting' },
  pending: { label: '排队中', kind: 'queued' },
  running: { label: '下载中', kind: 'running' },
  failed: { label: '失败', kind: 'failed' },
});

export function statusBadge(card) {
  const task = TASK_BADGE[card?.taskState];
  if (task) return task;
  if (card?.downloadState === 'downloaded') return { label: '已保存', kind: 'downloaded' };
  if (card?.downloadState === 'deleted') return { label: '图片已删除', kind: 'deleted' };
  return null;
}
