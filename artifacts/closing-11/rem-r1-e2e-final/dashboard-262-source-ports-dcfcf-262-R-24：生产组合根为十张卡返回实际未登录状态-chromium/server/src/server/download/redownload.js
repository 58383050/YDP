// 588：库域缺失文件 → 下载域卡片请求的唯一转接口。
// 只按瀑布流读面已产出的卡片 relPath 命中作品（匹配规则仍只有 waterfall/repository 一处），
// 命中后走与点击下载同一条 requestCard 准入，不另建任务入口。
export function createRedownload({ cardsOf, requestCard }) {
  return async function redownload({ artistId, relPath, force = false }) {
    const card = cardsOf(artistId).find((entry) => entry.relPath === relPath);
    if (!card) return null;
    return requestCard({ workId: card.workId, pageKey: card.pageKey, force });
  };
}
