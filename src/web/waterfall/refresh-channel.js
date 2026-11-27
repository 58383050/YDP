// B05 M5 整改 r16-b01：刷新通道的唯一实现——请求体构造、版本归属、提交结果三件事。
// 从 WaterfallPage.vue 按功能边界移出（单文件 20 KB 上限）；页面只装配依赖并转调。
// 请求体只在此构造：带不带 anchorWorkId 即语义（无锚＝第 1 页）。
// 返回 'applied' | 'superseded' | 'failed'：是否已应用只由 applyView 的提交结果回答，
// 不另存已应用标记；'superseded'＝本份已被更新的刷新取代，由调用方决定是否重取。
export function createRefreshChannel({
  view,
  applyView,
  clearSeekIntent,
  onReady,
  setError,
  visibleAnchor,
  artistIdOf = () => null,
  viewTokenOf = () => 0,
  fetchRefresh = (body) =>
    fetch('/api/waterfall/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // 刷新只替换本页所属的浏览文档（服务端按 viewId 定位；另一页签的视图不受影响）。
      body: JSON.stringify(body),
    }).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    }),
}) {
  return async function refresh({ keepPosition = true } = {}) {
    // 归属＝发起时的文档 viewId/代次与版本（`setWaterfallView` 仍是唯一写入点）：期间已切画师
    // 或已有更新的刷新提交，本次结果/失败就不属于当前视图，整体丢弃。
    const ownerViewId = view().viewId;
    const ownerVersion = view().version;
    const ownerToken = viewTokenOf();
    try {
      const artistId = artistIdOf();
      const payload = await fetchRefresh({
        strict: view().strict || null,
        viewId: ownerViewId,
        ...(Number.isInteger(artistId) && artistId > 0 ? { artistId } : {}),
        ...(keepPosition ? { anchorWorkId: visibleAnchor() } : {}),
      });
      if (view().viewId !== ownerViewId || viewTokenOf() !== ownerToken || payload.version < view().version) {
        return 'superseded';
      }
      if (!applyView(payload)) return 'failed'; // 实例已销毁：本批响应不属于当前文档
      onReady();
      // 同一组件生命周期内新文档 version 从 1 起：旧文档残留的跳页意图必须在这里清掉，
      // 否则会被 watch 以同号 version 重放（r7 O-05）。
      const leftover = view().seekRequest;
      if (leftover !== null) clearSeekIntent(leftover.seq);
      setError('');
      return 'applied';
    } catch (err) {
      if (view().viewId !== ownerViewId || viewTokenOf() !== ownerToken || view().version !== ownerVersion) {
        return 'superseded'; // 失败已属旧视图，当前视图不受影响
      }
      setError(String(err?.message ?? err));
      return 'failed';
    }
  };
}
