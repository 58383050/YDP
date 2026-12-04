// B09 整改 r7b（seq 526 / G-CAND-547 第 3 段）：「要不要再问这张图」的唯一权威判定。
// 纯函数，不碰外部：输入是库里那行的状态与指纹，以及刚刚读到的当前内容指纹；输出只有四种：
//   missing ＝ 文件读不到，不能问（advance 只会记一次 failed(file_missing)，不当成无命中）
//   query   ＝ 要问（reset 为真时先把旧指纹与旧结论一起作废）
//   skip    ＝ 已有结论且内容没变，本次不问（no_match/conflict 等人判断，verified 已完成）
// 重试只在这里定义：pending（还没问）与 failed（限流/网络/未接入/文件曾缺失）都要再问一次。
// canContinue 与同根复用只能投影本函数的结果（repository.js），不得另写一份状态判定。

const AWAITING_QUERY = new Set(['pending', 'failed']);

// 未问过的排在待重试之前：否则 limit 较小时，排在前面的失败行会每轮被重试，
// 后面的图永远轮不到（饥饿）。两组各自保持 ordinal 顺序。
export function orderForAdvance(images) {
  const rank = (image) => (image.status === 'pending' ? 0 : 1);
  return [...images].sort((a, b) => rank(a) - rank(b) || a.ordinal - b.ordinal);
}

export function planQuery({ image, currentSha256 }) {
  if (currentSha256 === null) return { action: 'missing' };
  if (currentSha256 !== image.sha256) return { action: 'query', reset: true };
  if (AWAITING_QUERY.has(image.status)) return { action: 'query', reset: false };
  return { action: 'skip' };
}
