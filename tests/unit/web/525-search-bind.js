// 测试替身：按检索会话接口装配（注入假 fetch、同步 nextTick、可见集与假滚动）。
// 不再复制宿主字段/方法：会话状态由模块持有，测试只读 session.state 与注入的 focused。
import { createSearchSession } from '../../../src/web/misc-search/artist-search.js';
import { mergeSearchIds, uidMatchIds } from '../../../src/web/artist-panel/panel-model.js';

export function sessionFor({ artists = [], fetchImpl, visible = null, refresh = async () => undefined }) {
  const focused = [];
  let session = null;
  session = createSearchSession({
    uidMatchIds,
    artists: () => artists,
    fetch: fetchImpl,
    searchIds: () => mergeSearchIds(session.state.hits, session.state.uidHits),
    nextTick: (callback) => callback(),
    scrollToArtist: (artistId) => {
      if (visible !== null && !visible.includes(artistId)) return false;
      focused.push(artistId);
      return true;
    },
    refresh,
  });
  return { session, focused };
}

export function onSubmitOf(source, setPanelMode) {
  const start = source.indexOf('    onSubmit(text) {');
  const end = source.indexOf('    onFocusRequest(request) {');
  if (!(start >= 0 && end > start)) throw new Error('onSubmit 不在组件内');
  return Function('setPanelMode', `return ({${source.slice(start, end)}}).onSubmit;`)(setPanelMode);
}
