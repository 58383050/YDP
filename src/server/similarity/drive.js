// B05 M5（GM-303/304）：相似轮的三处生产驱动——进页、抓取结算、不重开页面的恢复。
// 三处都只做接线：读既有事实（当前勾选／持久层 running 轮），交给 runner 推进；
// 不新增定时器、不新增第二条事件通道、不在此重写推进逻辑。

// @state-holder similarity-deferred-entry — one pending page entry per server instance.
export function createSimilarityDrive({ runner, listSelection, isImportPending = () => false }) {
  let entryPending = false;
  function onEntry() {
    if (runner == null) return;
    if (isImportPending()) {
      entryPending = true;
      return;
    }
    entryPending = false;
    const artistIds = listSelection();
    runner.startForSelection(artistIds);
    for (const artistId of artistIds) runner.runPending({ artistId }).catch(() => {});
  }
  return {
    onArtistProgress(artistId) {
      runner?.runPending({ artistId }).catch(() => {});
    },
    // 进页：当前勾选开轮并立即推进（不只「预热」等后续事件）。
    onEntry,
    // 抓取结算：关轮是抓取侧唯一的可信终止时刻（crawl/rounds.js#closeIfIdle 回调）。
    onRoundClosed(crawlRoundId) {
      if (runner == null) return;
      runner.runPending({ crawlRoundId, selectedArtistIds: listSelection() }).catch(() => {});
    },
    // 恢复：持久层的 running 轮续跑（不重开页面、不依赖当前勾选）。
    resume() {
      if (runner == null) return;
      if (entryPending) onEntry();
      runner.resume();
    },
  };
}
