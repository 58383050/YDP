// 本地业务快照各有独立截止时间。超时沿调用方既有失败路径处理，不重放写操作。
export function localReadOptions() {
  return { signal: AbortSignal.timeout(15000) };
}
