// B05 M5 前端纯函数（方案 §2.6）：DPY 锚点提取的唯一实现。

export function dpyAnchor(card) {
  if (card?.workId == null || !Number.isInteger(card.workId) || card.workId <= 0) return null;
  return { anchorWorkId: card.workId };
}
