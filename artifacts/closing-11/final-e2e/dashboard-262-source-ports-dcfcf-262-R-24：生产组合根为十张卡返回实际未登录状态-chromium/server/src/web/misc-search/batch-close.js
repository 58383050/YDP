// B09 seq 526：关闭批次后页面的唯一去向。
// 批次行随「全部已决」一起删除时（batchKept=false），同一 batchId 必然读不回——
// 不再发第二次 GET，直接回空态；只有批次仍保留时才回读未决项与进度。
export async function closeAndReload({ closeBatch, readBatch, batchId, apply }) {
  const closed = await closeBatch(batchId);
  if (!closed.batchKept) {
    apply(null);
    return null;
  }
  const payload = await readBatch(batchId);
  apply(payload);
  return payload;
}
