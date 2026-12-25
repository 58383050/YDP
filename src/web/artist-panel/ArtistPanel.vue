<template>
  <aside
    class="artist-panel"
    :style="cssVars"
    data-testid="artist-panel"
  >
    <PanelHeader
      :term="ui.panelSearch"
      :sort="ui.panelSort"
      :mode="ui.panelMode"
      :selected-total="selectedTotal"
      :selected-in-filter="selectedInFilter"
      :new-site-count="newSiteArtistCount"
      :filtering="filtering"
      :hidden="headerHidden"
      :busy="search.busy"
      :message="messageText"
      @input="onInput"
      @submit="onSubmit"
      @sort="onSort"
      @exception="enterException"
      @new-site-filter="toggleNewSiteFilter"
      @close="$emit('close')"
    />

    <ExceptionFilterBar
      v-if="ui.panelMode === 'exception'"
      :count="filteredArtists.length"
      :error="openItemsError"
      :loaded="openItemsLoaded"
      @exit="exitException"
    />

    <PanelList
      ref="list"
      :entries="entries"
      :ui="ui"
      :notice-text="noticeText"
      :added="added"
      :miss="addedMiss"
      :identify="search.identify"
      :import-candidate="session.importCandidate"
      :binding-targets="artists"
      :empty-state="emptyState"
      :has-artists="(panel.artists ?? []).length > 0"
      :applied-term="search.term"
      :error-text="emptyErrorText"
      @scrolled="onScrolled"
      @view-added="viewAdded"
      @close-candidates="closeCandidates"
      @associate="onAssociate"
      @confirmed="onConfirmed"
      @select="onSelect"
      @select-batch="onSelectBatch"
      @solo="onSolo"
      @new-site="onNewSiteSolo"
      @society="onSociety"
      @manage="$emit('manage', $event)"
      @other="toggleOther"
      @rescan-menu="openRescanMenu"
      @clear="clearSearch"
      @retry="retry"
      @focus-search="focusSearch"
    />

    <OtherSourcesPopover
      v-if="popoverRow"
      :sources="popoverSources"
      :anchor="anchor"
      @close="closePopover"
    />
    <ArtistRescanMenu
      v-if="rescanTarget"
      :target="rescanTarget"
      :refresh="refresh"
      @dismiss="rescanTarget = null"
    />
  </aside>
</template>

<script>
import tokens from '../shell/tokens.json';
import {
  bumpSelectionRevision,
  setExceptionIds,
  clearPanelLocate,
  getPanelUi,
  getShell,
  getWaterfallUi,
  onReviewChanged,
  setExceptionNewBatch,
  setPanelLocateResult,
  setPanelMode,
  setPanelPopover,
  setPanelSearch,
  setPanelSort,
  setViewingArtist,
  showExceptionNotice,
} from '../shell/store.js';
import {
  anchorInsideBody,
  buildEntries,
  exceptionIdSet,
  filterRows,
  mergeSearchIds,
  nextExceptionTarget,
  popoverAfterRefresh,
  popoverAfterToggle,
  popoverClosesOnDown,
  popoverEntry,
  uidMatchIds,
} from './panel-model.js';
import PanelHeader from './PanelHeader.vue';
import ExceptionFilterBar from './ExceptionFilterBar.vue';
import PanelList from './PanelList.vue';
import { writeSelection } from './panel-selection.js';
import OtherSourcesPopover from './OtherSourcesPopover.vue';
import ArtistRescanMenu from './ArtistRescanMenu.vue';
import { onArtistFocus } from '../misc-search/artist-focus.js';
import * as search from '../misc-search/artist-search.js';
import { createPanelFeed } from './panel-feed.js';
import { setNewSiteOnly } from '../waterfall/new-site-state.js';

const C = tokens.colors;
const L = tokens.layout;
const RS = tokens.rowState;

export default {
  name: 'ArtistPanel',
  inject: ['applySoloSelection'],
  components: { PanelHeader, ExceptionFilterBar, PanelList, OtherSourcesPopover, ArtistRescanMenu },
  props: {
    panel: { type: Object, default: () => ({ artists: [], societies: [], counts: { total: 0 } }) },
    panelState: { type: String, default: 'ready' },
    refresh: { type: Function, default: () => Promise.resolve() },
    added: { type: Object, default: null },
    modalOpen: { type: Boolean, default: false },
    pointerInside: Boolean,
  },
  data() {
    // 检索会话必须在 watcher 建立之前就绪：Vue 2 在 created 之前创建 watcher，
    // 列表投影（filtering/searchIds/entries/popoverRow/exceptionOrder）会立刻读 search.hits。
    const session = search.createSearchSession({
      uidMatchIds,
      artists: () => this.artists,
      searchIds: () => this.searchIds,
      scrollToArtist: (artistId) => this.scrollToArtist(artistId),
      nextTick: (callback) => this.$nextTick(callback),
      refresh: () => this.refresh(),
    });
    this.session = session;
    return {
      ui: getPanelUi(),
      search: session.state, // 检索会话状态（由 artist-search 的会话持有，本组件只读渲染）
      openSubjects: [], // 上次成功读取到的 open 人工待办 subject（读取失败时保持原值）
      openItemSeq: {}, // subject → 最近新建次序（L02=B 排序键，seq 188/193）
      openItemsError: false, // 最近一次读取是否失败（失败不覆盖真实集合，seq 187/192/196）
      openItemsLoaded: getPanelUi().exceptionIds != null, // 是否已有过一次成功读取（决定失败文案能否引用「上次 N 位」）
      headerHidden: false,
      selectionError: '', // 勾选写入失败的独立反馈（不并入检索错误，避免污染重试语义）
      anchor: { top: 0, right: 0, bottom: 0, left: 0 },
      addedMiss: false,
      rescanTarget: null,
    };
  },
  computed: {
    artists() {
      return this.panel.artists ?? [];
    },
    filtering() {
      return this.ui.panelMode !== 'search' || this.search.hits !== null || this.search.uidHits !== null;
    },
    newSiteArtistCount() {
      return this.artists.filter((row) => (row.newSiteWorks?.count ?? 0) > 0).length;
    },
    searchIds() {
      return mergeSearchIds(this.search.hits, this.search.uidHits);
    },
    exceptionIds() {
      return exceptionIdSet(this.artists, this.openSubjects);
    },
    filteredArtists() {
      return filterRows(this.artists, this.ui.panelMode, this.searchIds, this.exceptionIds);
    },
    // 异常集合的显示序，供「下一位」定位使用。
    exceptionOrder() {
      return this.ui.panelMode === 'exception' ? this.entries.map((row) => row.artistId) : [];
    },
    entries() {
      return buildEntries(
        this.filteredArtists,
        this.panel.societies,
        this.ui.panelMode,
        this.ui.panelSort,
        this.openItemSeq,
      );
    },
    selectedTotal() {
      return this.artists.filter((row) => row.selected === true).length;
    },
    selectedInFilter() {
      return this.filteredArtists.filter((row) => row.selected === true).length;
    },
    noticeText() {
      return this.ui.exceptionNotice === null ? '' : this.ui.exceptionNotice.text;
    },
    emptyState() {
      if (this.search.error !== '') return 'error';
      return this.panelState === 'ready' ? 'ready' : this.panelState;
    },
    emptyErrorText() {
      return this.search.error !== '' ? this.search.error : '画师记录读取失败';
    },
    // 提示位只有一个：检索错误／检索提示／勾选失败各自独立成段，同时存在时一并显示。
    messageText() {
      return [this.search.error, this.search.note, this.selectionError].filter((text) => text !== '').join('；');
    },
    popoverRow() {
      return popoverEntry(this.entries, this.ui.panelPopover);
    },
    popoverSources() {
      return this.popoverRow === null ? [] : this.popoverRow.otherSources ?? [];
    },
    cssVars() {
      // 暗色冷启动与运行时切换都走同一读取点（$vuetify.theme.dark），不再恒取 light 常量。
      const dark = this.$vuetify.theme.dark === true;
      const palette = dark ? C.dark : C.light;
      return {
        '--ap-width': '50vw',
        '--ap-top': `${getShell().topbarHidden ? 0 : L.appBarHeightPx}px`,
        '--ap-gap': `${L.gapPx}px`,
        '--ap-radius': `${L.radiusPx}px`,
        '--ap-motion': `${L.motionMs}ms`,
        '--ap-border': palette.border,
        '--ap-bg': palette.background,
        '--ap-surface': dark ? 'rgba(30,30,30,.82)' : 'rgba(233,238,246,.82)',
        '--ap-field': dark ? palette.border : C.light.field,
        '--ap-text': palette.text,
        '--ap-exception-bg': dark ? RS.exceptionBackgroundDark : RS.exceptionBackgroundLight,
        '--ap-scanning-bg': dark ? RS.scanningBackgroundDark : RS.scanningBackgroundLight,
        '--ap-title-size': `${L.titleFontSizePx}px`,
        '--ap-body-size': `${L.bodyFontSizePx}px`,
        '--ap-control-size': `${L.controlFontSizePx}px`,
      };
    },
  },
  watch: {
    pointerInside(inside) {
      if (inside) this.cancelLeave();
      else this.scheduleLeave();
    },
    // F-05 / G-CAND-204：面板随后台事实重取（panel-changed 等）时同步重读开放待办——这是
    // 「后台真实清零」的观测路径；与 review-changed 的人工重读分开，只有后台清零给一次说明。
    panel() {
      if (this.ui.panelMode === 'exception') this.fetchOpenItems({ source: 'background' });
    },
    'ui.runGeneration'() {
      this.session.clear();
      this.openItemsLoaded = false;
      this.openSubjects = [];
      this.fetchOpenItems();
    },
    // seq 501/522：浮层只随可见结果集。
    popoverRow(row) {
      if (this.ui.panelPopover === null) return;
      if (row === null || !popoverAfterRefresh(this.popoverSources)) {
        this.closePopover();
        return;
      }
      this.$nextTick(this.reanchor);
    },
    'entries.length'() {
      this.$nextTick(this.measure);
    },
    // seq 186/190/194/202：当前查看画师退出异常集合时定位相邻下一位。
    exceptionOrder(next, before) {
      if (this.ui.panelMode !== 'exception') return;
      const viewing = this.ui.viewingArtistId;
      if (viewing === null || !before.includes(viewing) || next.includes(viewing)) return;
      const target = nextExceptionTarget(before, next, viewing);
      if (target === undefined) return;
      this.$nextTick(() => this.scrollToArtist(target));
    },
    added() {
      this.addedMiss = false;
    },
    // seq 195：右侧提示选定画师后的定位请求，只滚动到该行。
    'ui.panelLocate'(request) {
      if (request === null) return;
      const ok = this.ui.panelMode === 'exception' && this.panelState === 'ready' && !this.openItemsError
        && this.exceptionIds.has(request.artistId) && this.scrollToArtist(request.artistId);
      setPanelLocateResult(request.seq, ok);
      clearPanelLocate(request.seq);
    },
  },
  created() {
    this.popoverTrigger = null;
    this.leaveTimer = null;
    this.unwatchArtistFocus = onArtistFocus((request) => this.onFocusRequest(request));
    this.feed = createPanelFeed(this, {
      setNewBatch: setExceptionNewBatch, setExceptionIds,
      // 批次存于会话层（右侧提示卡的对象），左侧关闭重建后仍能观测到同一批次。
      batchIds: () => getPanelUi().exceptionNew?.ids ?? [],
    });
  },
  mounted() {
    this.fetchOpenItems();
    // 审核结论触发的重读：事件来源由生产 review-changed 携带；人工结论＝manual（静默），
    // 受理/合入等后台写入＝background（真实清零给一次说明，G-CAND-204）。
    this.unwatchReview = onReviewChanged((_revision, source) =>
      this.fetchOpenItems({ source: source === 'background' ? 'background' : 'manual' }));
    window.addEventListener('keydown', this.onKeydown);
    window.addEventListener('resize', this.onViewportChange);
    document.addEventListener('mousedown', this.onDocumentDown);
    // 测量与会话态滚动位置恢复（§6.4）在 PanelList.mounted 内闭合；检索草稿恢复在此。
    this.$nextTick(() => {
      this.restoreSearch(true);
    });
  },
  beforeDestroy() {
    // F-05：销毁即不再观测读取结果——旧实例的迟到响应不得改写会话批次或筛选态。
    this.feed.dispose();
    if (this.unwatchReview) this.unwatchReview();
    window.removeEventListener('keydown', this.onKeydown);
    window.removeEventListener('resize', this.onViewportChange);
    document.removeEventListener('mousedown', this.onDocumentDown);
    clearTimeout(this.leaveTimer);
    this.unwatchArtistFocus();
    setPanelPopover(null);
  },
  methods: {
    openRescanMenu(target) {
      this.cancelLeave();
      this.rescanTarget = target;
    },
    onInput(text) {
      setPanelSearch(text);
      this.session.filter(text);
      this.selectionError = '';
    },
    onSubmit(text) {
      if (this.ui.panelMode !== 'search') setPanelMode('search');
      this.selectionError = '';
      this.session.submit(text);
    },
    onFocusRequest(request) {
      return this.session.focus(request);
    },
    closeCandidates() {
      this.session.closeCandidates();
    },
    onAssociate(artistId) {
      return this.session.associate(artistId);
    },
    clearSearch() {
      setPanelSearch('');
      this.session.clear();
    },
    restoreSearch(initial = false) {
      this.session.restore(this.ui.panelSearch, this.ui.panelMode, initial);
    },
    retry() {
      return this.session.retry();
    },
    focusSearch() {
      const input = this.$el.querySelector('[data-testid="panel-search"]');
      if (input) input.focus();
    },
    onConfirmed() {
      this.session.closeCandidates();
      return this.refresh();
    },
    onSort(sort) {
      setPanelSort(sort);
      this.$nextTick(this.measure);
    },
    // ---- 异常筛选（seq 143 / 185—196）：读面状态机在 exception-feed.js ----
    fetchOpenItems(options) {
      return this.feed.read(options);
    },
    enterException() {
      this.feed.observe();
      setPanelMode('exception');
      this.session.cancel();
      this.$nextTick(this.measure);
    },
    toggleNewSiteFilter() {
      const next = this.ui.panelMode === 'new-site' ? 'search' : 'new-site';
      setPanelMode(next);
      if (next === 'new-site') this.session.cancel();
      else this.restoreSearch(false);
      this.$nextTick(this.measure);
    },
    exitException() {
      this.leaveException(false);
    },
    leaveException(notice) {
      setPanelMode('search');
      if (notice) showExceptionNotice('待确认事项已全部解决');
      this.restoreSearch(false);
      this.$nextTick(this.measure);
    },
    // ---- 选择 / 单独查看 / 来源管理 ----
    async saveSelection(artistIds, selected, exclusive) {
      const result = await writeSelection(artistIds, selected, exclusive);
      this.selectionError = result.failed.length === 0 ? '' : '勾选未保存';
      if (exclusive && result.ok) {
        if (window.scrollY > 0) bumpSelectionRevision();
        this.applySoloSelection(artistIds[0]);
      } else if (result.failed.length < artistIds.length) {
        bumpSelectionRevision();
        await this.refresh();
      }
      return result.ok;
    },
    async onSelect({ artistId, selected, event }) {
      const saved = await this.saveSelection([artistId], selected);
      if (!saved && event?.target) event.target.checked = !selected;
    },
    onSelectBatch({ artistIds, selected }) {
      return this.saveSelection(artistIds, selected);
    },
    onSolo({ artistId }) {
      setNewSiteOnly(false);
      setViewingArtist(artistId);
      return this.saveSelection([artistId], true, true);
    },
    onNewSiteSolo({ artistId }) {
      const row = this.artists.find((a) => a.artistId === artistId);
      setNewSiteOnly(true, { returnPage: 1, sources: row?.newSiteWorks?.sources ?? [], artistId });
      setViewingArtist(artistId);
      return this.saveSelection([artistId], true, true);
    },
    onSociety({ societyId }) {
      setNewSiteOnly(false);
      setViewingArtist(null);
      getWaterfallUi().societyId = societyId;
      bumpSelectionRevision();
    },
    // ---- 其他来源浮层（seq 465—471 / 500 / 501）----
    toggleOther({ entry, el }) {
      const next = popoverAfterToggle(this.ui.panelPopover, entry.artistId);
      if (next === null) {
        this.closePopover();
        return;
      }
      this.popoverTrigger = el;
      this.anchor = el.getBoundingClientRect();
      setPanelPopover(next);
    },
    closePopover() {
      setPanelPopover(null);
      this.popoverTrigger = null;
    },
    onDocumentDown(event) {
      if (this.ui.panelPopover === null) return;
      const insidePopover = Boolean(
        this.$el.querySelector('[data-testid="other-sources-popover"]')?.contains(event.target),
      );
      const insideTrigger = Boolean(this.popoverTrigger && this.popoverTrigger.contains(event.target));
      if (!popoverClosesOnDown({ openId: this.ui.panelPopover, insidePopover, insideTrigger })) return;
      this.closePopover();
    },
    reanchor() {
      if (this.ui.panelPopover === null) return;
      if (this.popoverTrigger === null || !this.popoverTrigger.isConnected) {
        this.closePopover();
        return;
      }
      const rect = this.popoverTrigger.getBoundingClientRect();
      const body = this.$refs.list.scrollerRect();
      // 锚定行完全离开列表可视范围 → 关闭（以真实列表视口与行位置判定，不用缓存下标/固定行高）。
      if (!anchorInsideBody(rect, body)) {
        this.closePopover();
        return;
      }
      this.anchor = { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left };
    },
    onViewportChange() {
      this.measure();
      this.reanchor();
    },
    // ---- 滚动几何入口（滚动容器在 PanelList 内；seq 122 / 506 / 513）----
    measure() {
      if (this.$refs.list) this.$refs.list.measure();
    },
    // seq 506：只处理本列表真实方向；向下超过 1 个间距收起、向上即刻显露，顶部始终显露。
    onScrolled({ top, delta }) {
      if (delta > L.gapPx && top > 0) this.headerHidden = true;
      else if (delta < -L.gapPx || top <= 0) this.headerHidden = false;
      this.reanchor();
    },
    scrollToArtist(artistId) {
      return this.$refs.list ? this.$refs.list.focusArtist(artistId) : false;
    },
    // seq 513：仅用户点击「查看画师」才按稳定画师 ID 定位；不可见时如实提示，不假称已定位。
    viewAdded() {
      if (this.added === null) return;
      this.addedMiss = !this.scrollToArtist(this.added.artistId);
    },
    // seq 186(2)/194(1)(2)：在真实集合内前进到相邻的下一位（相邻算法在 panel-model.js）。
    // ---- 关闭与离栏收起（seq 127 / 1010）----
    onKeydown(event) {
      if (event.key !== 'Escape') return;
      if (this.rescanTarget) {
        this.rescanTarget = null;
        return;
      }
      if (this.modalOpen) return; // 模态优先：Esc 只关模态（seq 126）
      this.$emit('close');
    },
    cancelLeave() {
      clearTimeout(this.leaveTimer);
    },
    scheduleLeave() {
      if (this.rescanTarget) return;
      if (this.modalOpen) return; // 126：模态打开/编辑中暂停离栏收起
      if (this.ui.panelPopover !== null) return; // 469：浮层是侧栏的合法交互子区域
      if (this.$el.contains(document.activeElement)) return; // 127(3)：有键盘焦点/编辑中不收起
      clearTimeout(this.leaveTimer);
      this.leaveTimer = setTimeout(() => {
        if (this.$el.contains(document.activeElement)) return;
        this.$emit('close');
      }, L.autoCloseDelayMs);
    },
  },
};
</script>

<style scoped>
.artist-panel {
  position: fixed;
  left: 0;
  top: var(--ap-top);
  transition: top 0.3s ease;
  bottom: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  width: var(--ap-width);
  max-width: 100vw;
  color: var(--ap-text);
  background: var(--ap-surface);
  backdrop-filter: blur(12px) saturate(180%);
  -webkit-backdrop-filter: blur(12px) saturate(180%);
  border-right: 1px solid var(--ap-border);
  font-size: var(--ap-body-size);
}
</style>
