// 645/652/736：短回执、任务与本地文件共享一个卡片角标，按此顺序呈现。
const BADGES = Object.freeze({
  original: { label: '原图已有', kind: 'exists' },
  submitting: { label: '正在提交…', kind: 'submitting' },
  pending: { label: '排队中…', kind: 'queued' },
  running: { label: '下载中…', kind: 'running' },
  waiting: { label: '等待自动重试…', kind: 'waiting' },
  failed: { label: '✘ 下载失败', kind: 'failed' },
  paused: { label: '已暂停', kind: 'paused' },
  cancelled: { label: '已取消', kind: 'cancelled' },
  exists: { label: '✔ 已存在', kind: 'exists' },
  downloaded: { label: '✔ 已保存', kind: 'downloaded' },
  deleted: { label: '图片已删除', kind: 'deleted' },
});

export function statusBadge(card, submission) {
  return BADGES[submission] ?? BADGES[card?.taskState] ?? BADGES[card?.localOriginal ? 'original' : card?.downloadState] ?? null;
}
