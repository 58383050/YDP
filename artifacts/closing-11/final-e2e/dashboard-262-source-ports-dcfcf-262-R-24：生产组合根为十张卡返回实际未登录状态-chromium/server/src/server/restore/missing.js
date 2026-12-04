// 无本地文件清单（seq 795/796/804/1035）：只按 owned/present 事实判定「现在没有本地文件」，
// 不判定缺失原因（从未下载／主动删除／意外丢失都在此），不触发任何下载。
// 下载态唯一判定仍是 library/download-state（经卡片 downloadState），本文件只做清单投影。
// recorded＝库内曾登记过该图的本地文件记录（含当前版或已知旧版 relPath，804）；无记录＝从未登记。
export function createMissingList({ artistIdsOf, cardsOf }) {
  const cards = () =>
    artistIdsOf()
      .flatMap((artistId) => cardsOf(artistId))
      .filter((card) => card.downloadState !== 'downloaded');
  return {
    cards,
    items: () =>
      cards().map((card) => ({
        workId: card.workId,
        pageKey: card.pageKey,
        artistId: card.artistId,
        sources: card.sources.map(({ source, sourcePid, originUrl }) => ({ source, sourcePid, originUrl })),
        recorded: card.owned !== null || card.relPath != null,
      })),
  };
}
