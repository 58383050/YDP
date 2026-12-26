// B05 M5 整改 r16-b01：刷新通道的唯一实现——请求体构造、版本归属、提交结果三件事。
// 从 WaterfallPage.vue 按功能边界移出（单文件 20 KB 上限）；页面只装配依赖并转调。
// 请求体只在此构造：带不带 anchorWorkId 即语义（无锚＝第 1 页）。
// 返回 'applied' | 'superseded' | 'failed'：是否已应用只由 applyView 的提交结果回答，
// 'superseded'＝响应已不归当前文档、版本或视口。
export function createRefreshChannel({
  view,
  applyView,
  clearSeekIntent,
  onReady,
  setError,
  visibleAnchor,
  onIdle = () => {},
  artistIdOf = () => null,
  societyIdOf = () => null,
  newSiteOnlyOf = () => false,
  viewTokenOf = () => 0,
  isActive = () => true,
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
  let activeScope;
  const belongsTo = ({ viewId, token }) => isActive() && view().viewId === viewId && viewTokenOf() === token;

  function scopeForRequest() {
    if (!activeScope || !belongsTo(activeScope)) {
      activeScope = { viewId: view().viewId, token: viewTokenOf(), inFlight: 0, serverVersion: view().version, top: null };
    }
    return activeScope;
  }

  async function request(scope, { rebuild } = {}) {
    const ownerVersion = view().version;
    const topAtStart = scope.top;
    const awaitingTop = Boolean(topAtStart?.done);
    const superseded = () => rebuild ? scope.top !== rebuild : awaitingTop || scope.top !== topAtStart;
    try {
      const artistId = artistIdOf();
      const societyId = societyIdOf();
      const newSiteOnly = newSiteOnlyOf() === true && !(Number.isInteger(societyId) && societyId > 0);
      const payload = await fetchRefresh({
        strict: view().strict || null,
        viewId: scope.viewId,
        ...(Number.isInteger(artistId) && artistId > 0
          ? { artistId }
          : Number.isInteger(societyId) && societyId > 0 ? { societyId } : {}),
        ...(newSiteOnly ? { newSiteOnly: true } : {}),
        ...(!rebuild ? { anchorWorkId: visibleAnchor() } : {}),
      });
      if (!belongsTo(scope)) return 'superseded';
      scope.serverVersion = Math.max(scope.serverVersion, payload.version);
      if (superseded()) {
        // 任何刷新都可能已替换服务端快照。等最新回顶落定，再用当前视口和筛选重取。
        while (scope.top?.done && belongsTo(scope)) await scope.top.done;
        if (belongsTo(scope) && needsReconciliation(scope)) return request(scope);
        return 'superseded';
      }
      if (payload.version < view().version) return 'superseded';
      if (!applyView(payload)) return 'failed'; // 实例已销毁：本批响应不属于当前文档
      onReady();
      // 同一组件生命周期内新文档 version 从 1 起：旧文档残留的跳页意图必须在这里清掉，
      // 否则会被 watch 以同号 version 重放（r7 O-05）。
      const leftover = view().seekRequest;
      if (leftover !== null) clearSeekIntent(leftover.seq);
      setError('');
      return 'applied';
    } catch (err) {
      if (!belongsTo(scope) || superseded() || view().version !== ownerVersion) {
        return 'superseded'; // 失败已属旧视图，当前视图不受影响
      }
      setError(String(err?.message ?? err));
      return 'failed';
    }
  }

  function needsReconciliation(scope) {
    return view().version < scope.serverVersion;
  }

  function isPageBlocked() {
    return Boolean(activeScope && belongsTo(activeScope) && activeScope.inFlight > 0);
  }

  async function track(scope, refresh) {
    scope.inFlight += 1;
    try {
      return await refresh();
    } finally {
      scope.inFlight -= 1;
      if (belongsTo(scope) && scope.inFlight === 0) onIdle();
    }
  }

  return {
    isPageBlocked,
    refresh() {
      const scope = scopeForRequest();
      return track(scope, () => request(scope));
    },
    rebuildFromTop(onApplied) {
      const scope = scopeForRequest();
      const rebuild = {};
      scope.top = rebuild;
      return track(scope, () => {
        rebuild.done = request(scope, { rebuild }).then((result) => {
          if (result !== 'applied' || scope.top !== rebuild || !belongsTo(scope)) return false;
          onApplied();
          return true;
        }).finally(() => {
          rebuild.done = null;
        });
        return rebuild.done;
      });
    },
  };
}
