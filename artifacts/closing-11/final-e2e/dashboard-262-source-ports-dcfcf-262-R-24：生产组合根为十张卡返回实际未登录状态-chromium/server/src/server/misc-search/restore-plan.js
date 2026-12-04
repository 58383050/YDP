// B09 整改 r8（seq 526 / G-CAND-547 第 1、3 段）：恢复侧的唯一判定。
// 只回答「下次打开要不要把这个批次恢复出来」，不回答「要不要再发查询」——后者在 advance-plan.js。
// G547 第 1 段列举的保留范围：原创/画师身份尚未核实、来源候选冲突、无匹配待人工判断、
// 被限流/网络失败待重试、已启动但尚未完成的搜图进度；第 2 段明确排除已核实且完成的图。
// failed(file_missing) 不在第 1 段列举：文件仍不在＝无活可干，不恢复（不推断新增保留义务）；
// 文件已回来（currentSha256 非 null）＝「已启动但尚未完成的搜图进度」，属必须恢复的未完任务。

const FILE_MISSING = 'file_missing';
const RESTORED = new Set(['pending', 'no_match', 'conflict', 'failed']);

// currentSha256＝当前内容指纹；null 表示此刻读不到该文件。只有 failed(file_missing) 需要它，
// 其余状态与内容无关。
export function needsRestore(image, currentSha256) {
  if (!RESTORED.has(image.status)) return false;
  if (image.status !== 'failed' || image.failureReason !== FILE_MISSING) return true;
  return currentSha256 !== null;
}

export function batchNeedsRestore(images, currentSha256Of) {
  return images.some((image) => needsRestore(image, currentSha256Of(image)));
}
