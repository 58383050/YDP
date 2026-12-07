// 预览缓存容量统计唯一实现（seq 106/107/109；F-06）：内存条目与磁盘条目共用同一
// 逐出算法和同一上限，不各写一套「条目数/字节数」判定。
export function overflowKeys(entries, { maxEntries = Infinity, maxBytes = Infinity } = {}) {
  let count = entries.length;
  let total = entries.reduce((sum, entry) => sum + (entry.bytes ?? 0), 0);
  const oldestFirst = [...entries].sort((a, b) => (a.lastUsedAt ?? 0) - (b.lastUsedAt ?? 0));
  const evicted = [];
  for (const entry of oldestFirst) {
    if (count <= maxEntries && total <= maxBytes) break;
    evicted.push(entry.key);
    count -= 1;
    total -= entry.bytes ?? 0;
  }
  return evicted;
}
