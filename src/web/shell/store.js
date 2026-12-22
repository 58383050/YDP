import Vue from 'vue';

// 会话内 UI 状态：开合开关（持久数据一律在 sqlite，不在此）。
// §6.4 会话态归属：reviewFilter（列表筛选，会话内不持久）在此；review-changed 的
// 自增计数与订阅者归 review-revision.js（同一问题一处持有）。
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
  // seq 188/191/195：异常筛选本次真正新进入的画师批次 { ids, seq }。只在本次运行内有意义：
  // 重启后进程重建即清空，不把重建的既有待办伪装成「本次新增」。
  exceptionNew: null,
  exceptionIds: null,
  runGeneration: 0,
  panelLocate: null, // { artistId, seq } 右侧提示选定的画师定位请求（ArtistPanel 消费）
  panelLocateResult: null, // { seq, ok } 左侧回报：该画师是否仍在当前可定位结果内
  reviewFilter: { status: '', kind: '', subject: '' },
  sourcePriorityRevision: 0, // 偏好包写入来源排序后的无值重读信号（seq 84）
  logsOpen: false, // seq 827：日志模态开合（顶栏按钮开，Esc/关闭钮收）；模态宿主在 App.vue
  // ---- S04 抓取仪表盘会话态（B04 M3；§6.2：会话内不持久，重启清空）----
  // 激活页不在此存：seq 276 规定每次重开激活页归位端口监控，DashboardPage 以本地 data 承载
  // （组件卸载即销毁＝重开自然归位），无需会话态第二份表示。
  // seq 274：四内页各自独立滚动位置记忆（切走保存、切回恢复；互不串用；重启清空）。
  dashboardScroll: { ports: 0, tasks: 0, results: 0, runtime: 0 },
  // seq 273/223/231：端口卡展开记忆（跨内页保留；上限两张，第三张自动收起最早展开者——
  // 单一实现在 togglePortExpanded）。元素按展开先后排列（逐出取最早＝数组首）。
  portExpanded: [],
  // SSE crawl-changed 自增计数（§5.2）：端口监控/运行状态页被动重取触发器，不携带业务载荷。
  crawlRevision: 0,
  // ---- B04 M4 任务内页会话态（§6.2：同次运行内保留，重启清空＝D014 不恢复所选任务）----
  // 272：切到其他 S04 内页再返回、或关闭 S04 重开后，恢复所选真实任务 ID/轮次与搜索筛选。
  // 分栏比例不在此存（282：跨刷新/重启持久化由 014 ui_pref 唯一承载，不在会话态重复表示）。
  taskUi: {
    selectedTaskId: null,
    openGroup: null,
    search: '',
    statusFilter: 'default', // 'default' | 'all' | 具体状态键
    // 339：各任务面「其他来源」父组开合——会话值，按面各持一份；切换任务或组件重挂载不清。
    otherOpen: { progress: false, lastRound: false },
    // 338/339：各任务面独立记忆主来源展开键。
    mainSourceOpen: { progress: null, lastRound: null },
    // 339：更早历史面按轮次的「其他来源」父组开合（轮次 ID 数组）。与 otherOpen 同一会话态，
    // 组件随任务切换重建后仍保留；外层轮次收起（327）不改写内层父组设定。
    historyOtherOpen: [],
  },
  // ---- B04 M5 成果内页会话态（§6.2：同次运行内保留，重启清空）----
  // 378/379/380：来源选择、页码、搜索词、画师展开态、其他来源父组开合与滚动/浏览画师锚点。
  // SUP-09/SUP-10：页码只在会话内，重启回第 1 页（本对象随进程重建）。
  resultsUi: {
    page: 1,
    sources: null, // null＝「全部来源」；数组＝具体来源多选
    allSources: true,
    q: '',
    expanded: [], // 已展开画师 id（344/345/359）
    otherOpen: false, // 「其他来源」父组开合（339）
  },
  // ---- B05 瀑布流会话态（§6.2：会话内不持久，重启清空）----
  // 冻结视图映射（viewId＋version）、当前页、筛选快照（strict）。页码草稿/预览导航序列/
  // 七入口横向滚动位分别随 M3/M4 同一对象扩展；位置锚点持久化不在会话态（走既有
  // /api/ui-prefs waterfall_anchor，§2.4 复用——SUP-09/10 页码回第 1 页由进程重建保证）。
  waterfallUi: {
    viewId: null,
    societyId: null, // 479 独立社团作品视图
    version: 0,
    page: 1,
    strict: '', // 筛选快照（严格/宽松值；枚举映射不预置，§18-1）
    // B05 M3：末页数唯一事实（服务端 pageCount 出料；0 仅表示首屏尚未提交，applyView 后恒为正整数）
    pageCount: 0,
    pageSize: 0,
    // B05 M3：跳页意图 {target, seq, version}|null——PageInput 唯一写，WaterfallPage 唯一清
    seekRequest: null,
    // 变更信号只通知重读，不存偏好值。
    columnsRevision: 0,
    displayPrefsRevision: 0,
    strictRevision: 0, // 偏好包写入筛选值后的重建信号（seq 84）
    resolutionRevision: 0,
    selectionRevision: 0,
    blacklistRevision: 0,
  },
  // ---- B05 M3 顶栏显隐位（seq 106/991；唯一键，组件内不另存 hidden）----
  shell: {
    topbarHidden: false,
  },
});

let noticeSeq = 0;
const crawlListeners = new Set();

export function togglePanel() {
  uiState.panelOpen = !uiState.panelOpen;
}

export function setPanelOpen(open) {
  uiState.panelOpen = open === true;
}

export function setLogsOpen(open) {
  uiState.logsOpen = open === true;
}

const downloadPanelState = Vue.observable({ open: false });

export function isDownloadPanelOpen() {
  return downloadPanelState.open;
}

export function toggleDownloadPanel() {
  downloadPanelState.open = !downloadPanelState.open;
}

export function setDownloadPanelOpen(open) {
  downloadPanelState.open = open === true;
}

// B06 M4（805—808）：补回面板开合与跨筛选已选集合（身份键数组＝唯一表示，计数由 restore-model 派生）。
const restoreUi = Vue.observable({ open: false, selected: [] });

export function isRestorePanelOpen() {
  return restoreUi.open;
}

export function setRestorePanelOpen(open) {
  restoreUi.open = open === true;
}

export function getRestoreSelected() {
  return restoreUi.selected;
}

export function setRestoreSelected(selected) {
  restoreUi.selected = selected;
}

// B07 M1：数据管理页面（备份/校验/比对）模态开合。
const dataManagementState = Vue.observable({ open: false });

export function isDataManagementOpen() {
  return dataManagementState.open;
}

export function setDataManagementOpen(open) {
  dataManagementState.open = open === true;
}

// B08 通知侧栏会话态（N03/N04：仅本次运行，重启即空、按活体事实重建）；revision＝SSE 重取触发器。
const notificationsUi = Vue.observable({ expanded: false, runId: null, model: { units: [] }, visibleKeys: [], revision: 0 });

export function getNotificationsUi() {
  return notificationsUi;
}

export function setNotificationsUi(patch) {
  if (patch.runId != null && notificationsUi.runId != null && patch.runId !== notificationsUi.runId) {
    uiState.panelSearch = '';
    uiState.panelDraft = '';
    setTaskOpenGroup(null);
    setTaskSelection(null);
    uiState.dashboardScroll.tasks = 0;
    setTaskHistoryOtherOpen([]);
    setExceptionNewBatch(null);
    uiState.exceptionNotice = null;
    uiState.exceptionIds = null;
    uiState.panelLocate = null;
    uiState.panelLocateResult = null;
    uiState.runGeneration += 1;
  }
  Object.assign(notificationsUi, patch);
}

export function bumpNotificationsRevision() {
  notificationsUi.revision += 1;
}

// 侧栏会话态的唯一读取入口（返回 observable 本体；组件只读/经下方函数改）。
export function getPanelUi() {
  return uiState;
}

// 模式互斥（seq 185）：search / exception / new-site 三者互斥，离开搜索保存草稿、返回搜索恢复。
export function setPanelMode(mode) {
  if (mode === uiState.panelMode) return;
  if (uiState.panelMode === 'search') uiState.panelDraft = uiState.panelSearch;
  if (mode === 'search') uiState.panelSearch = uiState.panelDraft;
  else uiState.panelSearch = '';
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
  if (artistId !== null) uiState.waterfallUi.societyId = null;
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

// ---- seq 188/191/195：异常筛选新增画师提示（右侧通知栏普通区）----
// 只保留「本次更新新进入」的那一批，替换而不累积；同一画师多条待办在源头已去重。
// ids=null＝本批对象全部解决，右侧据此把提示卡标为已解决（F-05）。
export function setExceptionIds(ids) {
  uiState.exceptionIds = ids;
}

let exceptionBatchSeq = 0;
export function setExceptionNewBatch(ids) {
  if (ids === null) {
    uiState.exceptionNew = null;
    return;
  }
  if (!Array.isArray(ids) || ids.length === 0) return;
  exceptionBatchSeq += 1;
  uiState.exceptionNew = { ids: [...new Set(ids)], seq: exceptionBatchSeq };
}

// 点击提示选定画师后的定位请求：右侧写入，左侧 ArtistPanel 消费并回报结果。
let panelLocateSeq = 0;
export function requestPanelLocate(artistId) {
  panelLocateSeq += 1;
  uiState.panelLocate = { artistId, seq: panelLocateSeq };
  return panelLocateSeq;
}

export function setPanelLocateResult(seq, ok) {
  uiState.panelLocateResult = { seq, ok: ok === true };
}

export function clearPanelLocate(seq) {
  if (uiState.panelLocate !== null && uiState.panelLocate.seq === seq) {
    uiState.panelLocate = null;
  }
}

// review-changed 的会话内计数与订阅拆至 review-revision.js（同一问题一处持有）；
// 本文件保留既有导出名，消费方 import 面不变。
export { bumpReviewRevision, onReviewChanged } from './review-revision.js';

// 会话内筛选态：返回 observable 内嵌对象本体（v-model 直改即响应式），跨页面切换保留。
export function getReviewFilter() {
  return uiState.reviewFilter;
}

// ---- S04 抓取仪表盘会话态（B04 M3）----

// seq 274/277：各页独立滚动记忆（DashboardPage 切页/切离时保存；键限四内页，不串用）。
// 值＝该页真实滚动位置：单栏页为数字（NaN 归 0）；任务页两栏各自滚动，存 { left, right }，
// 仍是同一份会话记忆，不另建第二套滚动状态。
export function setDashboardScroll(tab, value) {
  if (!(tab in uiState.dashboardScroll)) return;
  if (value != null && typeof value === 'object') {
    uiState.dashboardScroll[tab] = value;
    return;
  }
  uiState.dashboardScroll[tab] = Number.isFinite(value) ? value : 0;
}

// seq 223/231（PT11=C/PT14=A）+ 273（PG08=A）：端口卡展开/收起唯一实现。
// 收起＝移除该口；展开＝追加；第三张时收起最早展开者（数组首），不弹限制提示。
// 只收视觉展开态，已采集记录不动（不涉及任何后台操作）。
export function togglePortExpanded(port) {
  const list = uiState.portExpanded;
  const index = list.indexOf(port);
  if (index >= 0) {
    list.splice(index, 1);
    return;
  }
  if (list.length >= 2) list.shift(); // 231：自动收起最早展开者，无提示
  list.push(port);
}

// web/main.js 唯一调用方（SSE crawl-changed 订阅）：自增计数并通知订阅者（端口监控/
// 运行状态页重取），不携带业务载荷（变更数据一律由消费方经既有只读 GET 重取）。
export function bumpCrawlRevision() {
  uiState.crawlRevision += 1;
  for (const cb of crawlListeners) cb(uiState.crawlRevision);
}

// S04 页面唯一订阅入口（与 onReviewChanged 同法）；返回退订函数。
export function onCrawlChanged(cb) {
  crawlListeners.add(cb);
  return () => crawlListeners.delete(cb);
}

// ---- B04 M4 任务内页会话态（272/286/§5.2）----

// 任务页唯一读取入口（返回 observable 内嵌对象本体；v-model 直改即响应式）。
export function getTaskUi() {
  return uiState.taskUi;
}

export function setTaskSelection(taskId) {
  uiState.taskUi.selectedTaskId = taskId;
}

export function setTaskOpenGroup(group) {
  uiState.taskUi.openGroup = group;
}

export function setTaskSearch(term) {
  uiState.taskUi.search = typeof term === 'string' ? term : '';
}

export function setTaskStatusFilter(value) {
  uiState.taskUi.statusFilter = typeof value === 'string' ? value : 'default';
}

// 339：任务面「其他来源」父组开合（surface＝'progress' | 'lastRound'）。
export function setTaskOtherOpen(surface, open) {
  uiState.taskUi.otherOpen[surface] = open === true;
}

// 338/339：当前展开主来源键（surface＝'progress' | 'lastRound'）。唯一写入口，
// 读取经 getTaskUi().mainSourceOpen（与 createOtherGroupOpen 同法）。
export function setTaskMainSourceOpen(surface, key) {
  uiState.taskUi.mainSourceOpen[surface] = key;
}

// 339：历史面按轮次的「其他来源」父组开合（轮次 ID 数组，与 otherOpen 同一会话态对象）。
export function setTaskHistoryOtherOpen(roundIds) {
  uiState.taskUi.historyOtherOpen = roundIds;
}

// 任务页被动重取复用 S04 唯一订阅入口 onCrawlChanged（§5.2 / §11 P9 单事件类）：
// 抓取侧变更（端口观测、启动恢复回队、任务态变更）统一经 crawl-changed → crawlRevision
// 自增，任务页订阅后按当前选中任务重取对应 GET，不另建 taskRevision 第二套触发器。

// ---- B04 M5 成果内页会话态（378—382/SUP-09）----

// 成果页唯一读取入口（返回 observable 内嵌对象本体；v-model/数组直改即响应式）。
// 页码只在会话内（SUP-09：重启回第 1 页），不写 ui_pref。
export function getResultsUi() {
  return uiState.resultsUi;
}

// ---- 成果页会话态写入口（B05 存量整改 1.1-1；与本段既有 setPanel*/setTask* 同构）----
// 入参由调用方保证（搜索值来自原生输入、页码来自 v-for 与常量 1），setter 只做赋值，不二次校验。
export function setResultsQuery({ q, page }) {
  const r = uiState.resultsUi;
  r.q = q;
  r.page = page;
}

export function setResultsPage(page) {
  uiState.resultsUi.page = page;
}

export function toggleResultsSource(key) {
  const r = uiState.resultsUi;
  if (r.allSources) {
    r.allSources = false;
    r.sources = [key];
    return;
  }
  const list = r.sources ?? [];
  const i = list.indexOf(key);
  if (i >= 0) list.splice(i, 1);
  else list.push(key);
  r.sources = list.length === 0 ? null : list;
  if (list.length === 0) r.allSources = true;
}

export function selectAllResultsSources() {
  uiState.resultsUi.allSources = true;
  uiState.resultsUi.sources = null;
}

export function resetResultsExpanded() {
  uiState.resultsUi.expanded.splice(0);
}

export function toggleResultsArtist(artistId) {
  const list = uiState.resultsUi.expanded;
  const i = list.indexOf(artistId);
  if (i >= 0) list.splice(i, 1);
  else list.push(artistId);
}

export function toggleResultsOther() {
  uiState.resultsUi.otherOpen = !uiState.resultsUi.otherOpen;
}

// ---- B05 瀑布流会话态（§6.2；§2.4 独立命名导出，不改既有键）----

// 瀑布流唯一读取入口（返回 observable 内嵌对象本体；组件直改即响应式）。
export function getWaterfallUi() {
  return uiState.waterfallUi;
}

// 冻结视图提交（首次加载/刷新/跳页成功后原子写入；页码、页数与画面同源出自响应载荷——
// 字段由服务端快照 head 保证，此处按值直传，不做类型/范围修补）。唯一写入方＝WaterfallPage。
export function setWaterfallView({ viewId, version, page, pageCount, pageSize }) {
  const wf = uiState.waterfallUi;
  wf.viewId = viewId;
  wf.version = version;
  wf.page = page;
  wf.pageCount = pageCount;
  wf.pageSize = pageSize;
}

// 跳页意图的唯一清点（WaterfallPage.clearIntent 在 seq 仍相符时调用；不供组件直调）。
export function clearSeekRequest() {
  uiState.waterfallUi.seekRequest = null;
}

// 顶栏显隐位（scroll-visibility 指令回调唯一写入口；TopBar 读同一键渲染子区可见性）。
export function setTopbarHidden(hidden) {
  uiState.shell.topbarHidden = hidden === true;
}

export function getShell() {
  return uiState.shell;
}

// 筛选快照（严格/宽松）；切换时由 ViewFilterControl 写入并触发视图重建。
export function setWaterfallStrict(strict) {
  uiState.waterfallUi.strict = typeof strict === 'string' ? strict : '';
}

export function bumpStrictRevision() {
  uiState.waterfallUi.strictRevision += 1;
}

export function bumpResolutionRevision() {
  uiState.waterfallUi.resolutionRevision += 1;
}

export function bumpSelectionRevision() {
  uiState.waterfallUi.selectionRevision += 1;
}

export function bumpSourcePriorityRevision() {
  uiState.sourcePriorityRevision += 1;
}

export function getSourcePriorityRevision() {
  return uiState.sourcePriorityRevision;
}

export function bumpDisplayPrefsRevision() {
  uiState.waterfallUi.displayPrefsRevision += 1;
}

export function getDisplayPrefsRevision() {
  return uiState.waterfallUi.displayPrefsRevision;
}

export function bumpBlacklistRevision() {
  uiState.waterfallUi.blacklistRevision += 1;
}

export function getBlacklistRevision() {
  return uiState.waterfallUi.blacklistRevision;
}

// 列数变更信号（§5.6，与 bumpCrawlRevision 同法）：SettingsDrawer 保存成功后自增，不携带列数
// 值（列数事实仍只在 ui_pref ＋ WaterfallPage.columns）；消费方收到后重读同一偏好。
const columnsListeners = new Set();

export function bumpColumnsRevision() {
  uiState.waterfallUi.columnsRevision += 1;
  for (const cb of columnsListeners) cb(uiState.waterfallUi.columnsRevision);
}

// 瀑布流页唯一订阅入口；返回退订函数（beforeDestroy 调用，不跨会话残留监听）。
export function onColumnsChanged(cb) {
  columnsListeners.add(cb);
  return () => columnsListeners.delete(cb);
}
