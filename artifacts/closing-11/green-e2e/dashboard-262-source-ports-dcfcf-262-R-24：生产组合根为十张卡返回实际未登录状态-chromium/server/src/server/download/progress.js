// 正式下载（流式与缓冲统一）的实时字节进度（717/732；冻结件 L8366—8372 loaded/total 同口径）。
// 问题＝「进行中的下载任务已收多少字节」；与落盘 sink 解耦，移走本问题不影响传输与落盘。
// 无 ETA（83）：只出已收字节与响应声明的总长（未声明＝null）；按 minIntervalMs 节流推送。
export function createProgressBoard({ clock, notify, minIntervalMs = 1000 }) {
  const entries = new Map();
  return {
    of(taskId) {
      const entry = entries.get(taskId);
      return entry ? { receivedBytes: entry.receivedBytes, totalBytes: entry.totalBytes } : null;
    },
    report(taskId, receivedBytes, totalBytes) {
      const now = clock();
      const prev = entries.get(taskId);
      const notifiedAt = prev ? prev.notifiedAt : -Infinity;
      const shouldNotify = now - notifiedAt >= minIntervalMs;
      entries.set(taskId, {
        receivedBytes,
        totalBytes: totalBytes ?? null,
        notifiedAt: shouldNotify ? now : notifiedAt,
      });
      if (shouldNotify) notify({ kind: 'progress' });
    },
    clear(taskId) {
      entries.delete(taskId);
    },
  };
}
