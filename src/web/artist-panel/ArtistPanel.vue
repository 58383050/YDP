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
      :filtering="filtering"
      :hidden="headerHidden"
      :busy="search.busy"
      :message="messageText"
      @input="onInput"
      @submit="onSubmit"
      @sort="onSort"
      @exception="enterException"
      @close="$emit('close')"
      @focus-search="focusSearch"
    >
      <LocalLibraryImport :refresh="refresh" />
    </PanelHeader>

    <ExceptionFilterBar
      v-if="ui.panelMode === 'exception'"
      :count="filteredArtists.length"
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
  clearExceptionNotice,
  getPanelUi,
  onReviewChanged,
  setPanelMode,
  setPanelPopover,
  setPanelSearch,
  setPanelSort,
  setViewingArtist,
  showExceptionNotice,
} from '../shell/store.js';
import {
  buildEntries,
  exceptionIdSet,
  filterRows,
  mergeSearchIds,
  nextExceptionTarget,
  popoverEntry,
  uidMatchIds,
} from './panel-model.js';
import PanelHeader from './PanelHeader.vue';
import LocalLibraryImport from './LocalLibraryImport.vue';
import ExceptionFilterBar from './ExceptionFilterBar.vue';
import PanelList from './PanelList.vue';
import { writeSelection } from './panel-selection.js';
import OtherSourcesPopover from './OtherSourcesPopover.vue';
import ArtistRescanMenu from './ArtistRescanMenu.vue';
import { onArtistFocus } from '../misc-search/artist-focus.js';
import * as search from '../misc-search/artist-search.js';

const C = tokens.colors;
const L = tokens.layout;
const RS = tokens.rowState;

export default {
  name: 'ArtistPanel',
  components: { PanelHeader, LocalLibraryImport, ExceptionFilterBar, PanelList, OtherSourcesPopover, ArtistRescanMenu },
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
      openSubjects: [],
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
      return this.ui.panelMode === 'exception' || this.search.hits !== null || this.search.uidHits !== null;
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
    exceptionOrder() {
      // 异常集合的显示序（当前筛选/排序后的真实顺序），供「下一位」定位使用；
      // 不另建排序规则：定位只在眼前这份真实列表里按相邻关系前进/后退。
      return this.ui.panelMode === 'exception' ? this.entries.map((row) => row.artistId) : [];
    },
    entries() {
      return buildEntries(this.filteredArtists, this.panel.societies, this.ui.panelMode, this.ui.panelSort);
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
        '--ap-width': `${L.panelWidthPx}px`,
        '--ap-top': `${L.appBarHeightPx}px`,
        '--ap-gap': `${L.gapPx}px`,
        '--ap-radius': `${L.radiusPx}px`,
        '--ap-motion': `${L.motionMs}ms`,
        '--ap-border': palette.border,
        '--ap-bg': palette.background,
        '--ap-surface': palette.surface,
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
    noticeText(text) {
      if (text === '') return;
      const seq = this.ui.exceptionNotice.seq;
      clearTimeout(this.noticeTimer);
      this.noticeTimer = setTimeout(() => clearExceptionNotice(seq), tokens.notice.durationMs);
    },
    // seq 500/501/522：浮层只随可见结果集——仍可见则重定位，否则走同一个 closePopover。
    popoverRow(row) {
      if (this.ui.panelPopover === null) return;
      if (row === null || this.popoverSources.length === 0) {
        this.closePopover();
        return;
      }
      this.$nextTick(this.reanchor);
    },
    'entries.length'() {
      this.$nextTick(this.measure);
    },
    // seq 186/192/194/196：待办变化时按相邻关系定位下一位；真实归零则退出并给一次说明。
    exceptionOrder(next, before) {
      if (this.ui.panelMode !== 'exception') return;
      if (before.length === 0 || next.length === before.length) return;
      if (next.length === 0) {
        this.leaveException(true);
        return;
      }
      this.focusNextException(before, next);
    },
    added() {
      this.addedMiss = false;
    },
  },
  created() {
    this.popoverTrigger = null;
    this.leaveTimer = null;
    this.noticeTimer = null;
    this.unwatchArtistFocus = onArtistFocus((request) => this.onFocusRequest(request));
  },
  mounted() {
    this.fetchOpenItems();
    this.unwatchReview = onReviewChanged(() => this.fetchOpenItems());
    window.addEventListener('keydown', this.onKeydown);
    window.addEventListener('resize', this.onViewportChange);
    document.addEventListener('mousedown', this.onDocumentDown);
    // 测量与会话态滚动位置恢复（§6.4）在 PanelList.mounted 内闭合；检索草稿恢复在此。
    this.$nextTick(() => {
      this.restoreSearch(true);
    });
  },
  beforeDestroy() {
    if (this.unwatchReview) this.unwatchReview();
    window.removeEventListener('keydown', this.onKeydown);
    window.removeEventListener('resize', this.onViewportChange);
    document.removeEventListener('mousedown', this.onDocumentDown);
    clearTimeout(this.leaveTimer);
    clearTimeout(this.noticeTimer);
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
      if (this.ui.panelMode === 'exception') setPanelMode('search');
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
    // ---- 异常筛选（seq 143 / 185—196）----
    fetchOpenItems() {
      fetch('/api/review/items?status=open')
        .then((res) => (res.ok ? res.json() : { items: [] }))
        .then((data) => {
          this.openSubjects = data.items.map((entry) => entry.item.subjectKey);
        })
        .catch(() => {
          // 读取失败不清空已得结果：保持上一次真实集合，不伪造空集。
        });
    },
    enterException() {
      setPanelMode('exception');
      this.session.cancel();
      this.$nextTick(this.measure);
    },
    exitException() {
      this.leaveException(false);
    },
    // seq 192/196：筛选集合真实归零 → 自动退出并回普通列表；后台清零给一次 3 秒说明
    //（左侧结果区顶部，不放进右侧通知栏）。两种出口都按 D002 恢复并应用原搜索草稿。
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
      if (result.failed.length < artistIds.length) {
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
      setViewingArtist(artistId);
      return this.saveSelection([artistId], true, true);
    },
    // ---- 其他来源浮层（seq 465—471 / 500 / 501）----
    toggleOther({ entry, el }) {
      if (this.ui.panelPopover === entry.artistId) {
        setPanelPopover(null);
        return;
      }
      this.popoverTrigger = el;
      this.anchor = el.getBoundingClientRect();
      setPanelPopover(entry.artistId);
    },
    closePopover() {
      setPanelPopover(null);
      this.popoverTrigger = null;
    },
    onDocumentDown(event) {
      if (this.ui.panelPopover === null) return;
      const insidePopover = this.$el.querySelector('[data-testid="other-sources-popover"]');
      if (insidePopover && insidePopover.contains(event.target)) return;
      if (this.popoverTrigger && this.popoverTrigger.contains(event.target)) return;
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
      if (rect.bottom < body.top || rect.top > body.bottom) {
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
    focusNextException(before, after) {
      const target = nextExceptionTarget(before, after, this.ui.viewingArtistId);
      if (target === undefined) return;
      this.$nextTick(() => this.scrollToArtist(target));
    },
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
  bottom: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  width: var(--ap-width);
  max-width: 100vw;
  color: var(--ap-text);
  background: var(--ap-surface);
  border-right: 1px solid var(--ap-border);
  font-size: var(--ap-body-size);
}
</style>
