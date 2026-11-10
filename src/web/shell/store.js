import Vue from 'vue';

// 会话内 UI 状态：开合开关（持久数据一律在 sqlite，不在此）。
// §6.4 会话态归属：reviewFilter（列表筛选，会话内不持久）、reviewRevision（review-changed
// 自增计数，工作台重取触发器）也在此——与 panelOpen 同一事实源，不建第二套会话态。
// R2C-04：uiState 不公开——对外只暴露函数（取筛选对象/订阅 revision），消费方零直读。
// M5：画师侧栏的会话态也归此处（§6.4）：筛选模式、搜索草稿、排序、滚动位置、当前查看画师、
// 清零提示。侧栏组件关闭即销毁，这些状态仍保留在同一 observable 内，重开按原样恢复。
const uiState = Vue.observable({
  panelOpen: false,
  panelMode: 'search', // 'search' | 'exception'（§6.4 互斥模式位；只有一个生效）
  panelSearch: '', // 搜索框当前文本（同次运行有效；异常筛选期间整段入 panelDraft）
  panelDraft: '', // 异常筛选期间保留的名称搜索草稿（D002=A / D003=A）
  panelSort: 'name', // 'name' | 'name-desc' | 'default'
  panelScroll: 0,
  panelPopover: null, // 其他来源浮层的锚定画师 id（null＝无浮层；单开＝只有一个值，seq 470）
  viewingArtistId: null,
  exceptionNotice: null, // { text, seq } 一次性提示（seq 196）
  reviewFilter: { status: '', kind: '', subject: '' },
  reviewRevision: 0,
});

let noticeSeq = 0;
const reviewListeners = new Set();

export function togglePanel() {
  uiState.panelOpen = !uiState.panelOpen;
}

export function setPanelOpen(open) {
  uiState.panelOpen = open === true;
}

// 侧栏会话态的唯一读取入口（返回 observable 本体；组件只读/经下方函数改）。
export function getPanelUi() {
  return uiState;
}

// 模式互斥（seq 185）：进入异常筛选先把名称搜索存为非生效草稿并清空生效词；返回搜索时恢复并应用。
export function setPanelMode(mode) {
  if (mode === uiState.panelMode) return;
  if (mode === 'exception') {
    uiState.panelDraft = uiState.panelSearch;
    uiState.panelSearch = '';
  } else {
    uiState.panelSearch = uiState.panelDraft;
  }
  uiState.panelMode = mode;
}

export function setPanelSearch(term) {
  const text = typeof term === 'string' ? term : '';
  uiState.panelSearch = text;
  if (uiState.panelMode === 'search') uiState.panelDraft = text;
}

export function setPanelSort(sort) {
  uiState.panelSort = sort;
}

export function setPanelScroll(top) {
  uiState.panelScroll = Number.isFinite(top) ? top : 0;
}

// seq 470 单开：同一画师列表环境同时最多一个「其他来源」浮层——状态本身只有一格，
// 由结构保证互斥（不另写并发判定）。传 null 关闭。
export function setPanelPopover(artistId) {
  uiState.panelPopover = artistId ?? null;
}

export function setViewingArtist(artistId) {
  uiState.viewingArtistId = artistId;
}

// seq 196：一次性提示只在当前可见结果区顶部出现 3 秒；调用方按 seq 判断是否清除，
// 避免旧定时器清掉后来的一次新提示。
export function showExceptionNotice(text) {
  noticeSeq += 1;
  uiState.exceptionNotice = { text, seq: noticeSeq };
  return noticeSeq;
}

export function clearExceptionNotice(seq) {
  if (uiState.exceptionNotice !== null && uiState.exceptionNotice.seq === seq) {
    uiState.exceptionNotice = null;
  }
}

// web/main.js 唯一调用方（SSE review-changed 订阅）：自增计数并通知订阅者（工作台重取），
// 不携带业务载荷（变更数据一律由消费方经既有只读取面重取）。
export function bumpReviewRevision() {
  uiState.reviewRevision += 1;
  for (const cb of reviewListeners) cb(uiState.reviewRevision);
}

// 工作台唯一订阅入口（R2C-04 单消费方）；返回退订函数。
export function onReviewChanged(cb) {
  reviewListeners.add(cb);
  return () => reviewListeners.delete(cb);
}

// 会话内筛选态：返回 observable 内嵌对象本体（v-model 直改即响应式），跨页面切换保留。
export function getReviewFilter() {
  return uiState.reviewFilter;
}
