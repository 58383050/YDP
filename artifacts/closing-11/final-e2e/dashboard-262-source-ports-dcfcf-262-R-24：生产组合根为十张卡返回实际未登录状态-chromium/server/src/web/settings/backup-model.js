// 备份管理界面纯函数（seq 46/50/53/70/762/769）。
const KIND_LABELS = {
  daily: '每日自动备份',
  manual: '手动完整备份',
  import: '导入前快照',
  restore: '恢复前安全副本',
  migration: '迁移前原始快照',
};

export const DIFF_SECTIONS = [
  { key: 'artists', label: '画师' },
  { key: 'sourceLinks', label: '来源关联' },
  { key: 'dpy', label: 'DPY 标记' },
  { key: 'works', label: '作品记录' },
  { key: 'files', label: '本地文件记录' },
];

export function kindLabel(kind) {
  return KIND_LABELS[kind] ?? kind;
}

export function formatBytes(n) {
  if (!Number.isFinite(n)) return '—';
  if (n >= 1048576) return `${(n / 1048576).toFixed(2)} MiB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${n} B`;
}

export function formatTimestamp(ts) {
  if (!Number.isFinite(ts)) return '—';
  const d = new Date(ts);
  const pad = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
