// B05 M5 整改 r4c（R2-B06）：跳页意图与「加载更多」的唯一执行链。
// 意图槽、在途槽、版本归属、「仍是当前意图才提交」只在这里判定；组件只提供当前视图快照、
// 视图提交面、两处提示位与取页通道，不各存一套翻页状态。
import { pageQuery } from './request-query.js';
import { clearSeekRequest } from '../shell/store.js';

export function createPageNavigator(deps) {
  const { view, pendingOf, setPending, isEmptyView, applyView, setNotice, setError, scrollTop, fetchPage, viewTokenOf } = deps;

  // 两个唯一收口：清槽只在 seq 仍相符时；提交只认当前 seq。
  function clearIntent(seq) {
    if (view().seekRequest?.seq === seq) clearSeekRequest();
  }

  function commit(seq, payload) {
    if (view().seekRequest?.seq !== seq) return false;
    if (!applyView(payload)) return false;
    clearIntent(seq);
    return true;
  }

  // 唯一页请求执行器：加载更多（append）与跳页（seq）共用同一条取数/提交/收尾链。
  // G121 原子提交：在途期由 pendingPage 拦下重复发起；seq 非空时只提交「仍是当前意图」的响应。
  async function runPage(target, { append = false, seq = null } = {}) {
    if (pendingOf() !== null || deps.isPageBlocked?.()) return;
    setPending(target);
    // G-CAND-122：记下请求发起时的视图文档（viewId）＋代次＋版本（setWaterfallView 是唯一写入点）。
    const frozenView = view();
    const { viewId: ownerViewId, version: ownerVersion } = frozenView;
    const ownerToken = viewTokenOf();
    try {
      const qs = pageQuery(frozenView, target);
      const payload = await fetchPage(qs);
      // 请求发起后视图已换代或已切换画师/文档（新文档 version 同样从 1 起）：旧分页结果绝不混入新视图。
      if (view().viewId !== ownerViewId || viewTokenOf() !== ownerToken || view().version !== ownerVersion) {
        if (seq !== null) {
          clearIntent(seq);
          setNotice('视图已更新，本次跳转已取消');
        }
        return;
      }
      if (seq !== null) {
        if (!commit(seq, payload)) return; // 迟到响应：丢弃，不提交、不动槽
        setNotice('');
      } else if (!applyView(payload, { append })) return;
      setError('');
      if (!append) scrollTop(); // 加载更多保留当前滚动位置（连续浏览）
    } catch (err) {
      if (seq !== null) clearIntent(seq); // 失败/超时：清进行中标记，保留原页与画面
      if (view().viewId !== ownerViewId || viewTokenOf() !== ownerToken || view().version !== ownerVersion) return;
      setError(String(err?.message ?? err));
    } finally {
      setPending(null);
    }
  }

  // 在途导航持有意图，归零后才按已提交视图判定待执行意图（§5.2 通道契约）。
  function consumeSeek() {
    const req = view().seekRequest;
    if (req === null || pendingOf() !== null) return;
    if (isEmptyView()) {
      clearIntent(req.seq);
      setNotice('当前筛选无结果，无可跳转页');
      return;
    }
    if (req.version !== view().version) {
      clearIntent(req.seq);
      setNotice('视图已更新，本次跳转已取消');
      return;
    }
    return runPage(req.target, { seq: req.seq });
  }

  function loadMore() {
    return runPage(view().page + 1, { append: true });
  }

  return { consumeSeek, loadMore, clearIntent };
}
