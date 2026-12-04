// B09 整改 r6b（seq 526 / G-CAND-547 第 3 段）：从批次发现列表里取最近的待恢复批次。
// 纯函数：只按 batchId 排序；「下次打开要不要恢复」由服务端交出的 canRestore 回答，
// 「能不能再发查询」是另一件事（canContinue），前端两者都不另算。
export function resumableBatchOf(batches) {
  const ordered = [...(batches ?? [])].sort((a, b) => Number(b.batchId) - Number(a.batchId));
  return ordered.find((batch) => batch.canRestore === true) ?? null;
}
