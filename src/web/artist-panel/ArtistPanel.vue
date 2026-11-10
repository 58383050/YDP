<template>
  <!-- seq 119/1004：左侧 500px 覆盖式画师侧栏，叠在内容槽与瀑布流之上，不改变 #app 与顶栏宽度，
       不重算瀑布流列数/卡片列宽/视图锚点；关闭不跳页、不重置筛选与勾选。
       seq 127/1010：指针真正离开侧栏（且不在合法子区域、无聚焦编辑、无模态）经短延迟收起；
       关闭按钮与 Esc 明确关闭。 -->
  <aside
    class="artist-panel"
    :style="cssVars"
    data-testid="artist-panel"
    @mouseenter="cancelLeave"
    @mouseleave="scheduleLeave"
  >
    <PanelHeader
      :term="ui.panelSearch"
      :sort="ui.panelSort"
      :mode="ui.panelMode"
      :selected-total="selectedTotal"
      :selected-in-filter="selectedInFilter"
      :filtering="filtering"
      :hidden="headerHidden"
      :busy="busy"
      :message="searchError"
      @input="onInput"
      @submit="onSubmit"
      @sort="onSort"
      @exception="enterException"
      @close="$emit('close')"
    />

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
      :identify="identify"
      :empty-state="emptyState"
      :has-artists="(panel.artists ?? []).length > 0"
      :applied-term="appliedTerm"
      :error-text="emptyErrorText"
      @scrolled="onScrolled"
      @view-added="viewAdded"
      @close-candidates="identify = null"
      @confirmed="onConfirmed"
      @select="onSelect"
      @solo="onSolo"
      @manage="$emit('manage', $event)"
      @other="toggleOther"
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
  </aside>
</template>

<script>
// 画师侧栏宿主（seq 119/1004/127/1010）：检索（seq 10/66/C12）、异常筛选（seq 143/185—196）、
// 选择与单独查看、其他来源浮层宿主（seq 465—471/500/501）、关闭与离栏收起。
// 行数据派生与筛选/分组在 panel-model.js（纯函数）；列表结果区渲染与滚动几何在 PanelList.vue；
// 本文件不持有它们的重复表示。
import tokens from '../shell/tokens.json';
import {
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
  asHttpUrl,
  buildEntries,
  exceptionIdSet,
  filterRows,
  mergeSearchIds,
  nextExceptionTarget,
  popoverEntry,
  sortRows,
  uidMatchIds,
} from './panel-model.js';
import PanelHeader from './PanelHeader.vue';
import ExceptionFilterBar from './ExceptionFilterBar.vue';
import PanelList from './PanelList.vue';
import OtherSourcesPopover from './OtherSourcesPopover.vue';

const C = tokens.colors;
const L = tokens.layout;
const RS = tokens.rowState;

export default {
  name: 'ArtistPanel',
  components: { PanelHeader, ExceptionFilterBar, PanelList, OtherSourcesPopover },
  props: {
    panel: { type: Object, default: () => ({ artists: [], societies: [], counts: { total: 0 } }) },
    panelState: { type: String, default: 'ready' },
    refresh: { type: Function, default: () => Promise.resolve() },
    added: { type: Object, default: null },
    modalOpen: { type: Boolean, default: false },
  },
  data() {
    return {
      ui: getPanelUi(),
      hits: null, // 名称检索命中（server 查询面），null＝未检索
      uidHits: null, // 平台+UID 等值命中（已入库账号），null＝未检索
      appliedTerm: '',
      searchError: '',
      busy: false,
      identify: null,
      openSubjects: [],
      headerHidden: false,
      anchor: { top: 0, right: 0, bottom: 0, left: 0 },
      addedMiss: false,
    };
  },
  computed: {
    artists() {
      return this.panel.artists ?? [];
    },
    filtering() {
      return this.ui.panelMode === 'exception' || this.hits !== null || this.uidHits !== null;
    },
    searchIds() {
      return mergeSearchIds(this.hits, this.uidHits);
    },
    exceptionIds() {
      return exceptionIdSet(this.artists, this.openSubjects);
    },
    filteredArtists() {
      return filterRows(this.artists, this.ui.panelMode, this.searchIds, this.exceptionIds);
    },
    sortedArtists() {
      return sortRows(this.filteredArtists, this.ui.panelSort);
    },
    exceptionOrder() {
      // 异常集合的显示序（当前筛选/排序后的真实顺序），供「下一位」定位使用；
      // 不另建排序规则：定位只在眼前这份真实列表里按相邻关系前进/后退。
      return this.sortedArtists.map((row) => row.artistId);
    },
    entries() {
      return buildEntries(this.sortedArtists, this.panel.societies, this.ui.panelMode, this.ui.panelSort);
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
      if (this.searchError !== '') return 'error';
      return this.panelState === 'ready' ? 'ready' : this.panelState;
    },
    emptyErrorText() {
      return this.searchError !== '' ? this.searchError : '画师记录读取失败';
    },
    popoverRow() {
      return popoverEntry(this.entries, this.ui.panelPopover);
    },
    popoverSources() {
      return this.popoverRow === null ? [] : this.popoverRow.otherSources ?? [];
    },
    cssVars() {
      return {
        '--ap-width': `${L.panelWidthPx}px`,
        '--ap-top': `${L.appBarHeightPx}px`,
        '--ap-gap': `${L.gapPx}px`,
        '--ap-radius': `${L.radiusPx}px`,
        '--ap-motion': `${L.motionMs}ms`,
        '--ap-border': C.light.border,
        '--ap-bg': C.light.background,
        '--ap-surface': C.light.surface,
        '--ap-text': C.light.text,
        '--ap-exception-bg': RS.exceptionBackgroundLight,
        '--ap-scanning-bg': RS.scanningBackgroundLight,
        '--ap-title-size': `${L.titleFontSizePx}px`,
        '--ap-body-size': `${L.bodyFontSizePx}px`,
        '--ap-control-size': `${L.controlFontSizePx}px`,
      };
    },
  },
  watch: {
    noticeText(text) {
      if (text === '') return;
      const seq = this.ui.exceptionNotice.seq;
      clearTimeout(this.noticeTimer);
      this.noticeTimer = setTimeout(() => clearExceptionNotice(seq), tokens.notice.durationMs);
    },
    // seq 500/501/522：浮层合法性只跟随可见结果集——仍可见则按最新入口几何重定位，
    // 被筛掉/排走或来源清空则走同一个 closePopover（与外部点击、关闭按钮同一条关闭路径）。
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
    // seq 186/192/194/196：待办集合变化——仍有待办则按相邻关系定位下一位（当前/被解决者之后优先，
    // 无后继则退前一位）；真实归零则自动退出并回普通列表、给一次 3 秒说明。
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
  },
  mounted() {
    this.fetchOpenItems();
    this.unwatchReview = onReviewChanged(() => this.fetchOpenItems());
    window.addEventListener('keydown', this.onKeydown);
    window.addEventListener('resize', this.onViewportChange);
    document.addEventListener('mousedown', this.onDocumentDown);
    // 测量与会话态滚动位置恢复（§6.4）在 PanelList.mounted 内闭合；检索草稿恢复在此。
    this.$nextTick(() => {
      this.restoreSearch();
    });
  },
  beforeDestroy() {
    if (this.unwatchReview) this.unwatchReview();
    window.removeEventListener('keydown', this.onKeydown);
    window.removeEventListener('resize', this.onViewportChange);
    document.removeEventListener('mousedown', this.onDocumentDown);
    clearTimeout(this.leaveTimer);
    clearTimeout(this.noticeTimer);
    setPanelPopover(null);
  },
  methods: {
    // ---- 检索（seq 10 / 66 / C12）----
    onInput(text) {
      setPanelSearch(text);
      this.searchError = '';
    },
    onSubmit(text) {
      if (this.ui.panelMode === 'exception') setPanelMode('search');
      const term = String(text).trim();
      if (asHttpUrl(term) !== null) {
        this.searchError = '';
        this.hits = null;
        this.uidHits = null;
        this.appliedTerm = term;
        this.identifyByUrl(term);
        return;
      }
      this.identify = null;
      this.applySearch(term);
    },
    // 一次提交只发一次；失败如实报错，不自动重试（§10.1 D3）。
    identifyByUrl(url) {
      this.busy = true;
      this.identify = null;
      fetch('/api/identify', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url }),
      })
        .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
        .then(({ ok, body }) => {
          if (!ok) {
            this.searchError = `识别失败（${body.error ?? 'unknown'}）`;
            return;
          }
          this.identify = body;
        })
        .catch(() => {
          this.searchError = '识别失败，请重试';
        })
        .then(() => {
          this.busy = false;
        });
    },
    applySearch(term) {
      const text = String(term).trim();
      this.searchError = '';
      this.appliedTerm = text;
      if (text === '') {
        this.hits = null;
        this.uidHits = null;
        return Promise.resolve();
      }
      this.uidHits = uidMatchIds(this.artists, text);
      this.busy = true;
      // 名称匹配语义只有一份（服务端 names.js）：本面只取命中 id 集合，不复制匹配规则。
      // 查询串独立拼接，fetch 首参仍是 '/api/artist-panel' 字面量（§5.3 守卫口径）。
      const suffix = `?q=${encodeURIComponent(text)}`;
      return fetch('/api/artist-panel' + suffix)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => {
          this.hits = new Set(data.artists.map((row) => row.artistId));
          this.$nextTick(this.focusSingleHit);
        })
        .catch(() => {
          this.hits = new Set();
          this.searchError = '检索失败，请重试';
        })
        .then(() => {
          this.busy = false;
        });
    },
    focusSingleHit() {
      if (this.searchIds === null || this.searchIds.size !== 1) return;
      const [id] = [...this.searchIds];
      this.scrollToArtist(id);
    },
    clearSearch() {
      setPanelSearch('');
      this.appliedTerm = '';
      this.hits = null;
      this.uidHits = null;
      this.searchError = '';
      this.identify = null;
    },
    restoreSearch() {
      // 重开面板时按 §6.4 的会话态恢复上次检索（同次运行有效；重启清空）。
      if (this.ui.panelMode === 'search' && this.ui.panelSearch !== '') this.applySearch(this.ui.panelSearch);
    },
    retry() {
      if (this.searchError !== '') this.applySearch(this.appliedTerm);
      else this.refresh();
    },
    focusSearch() {
      const input = this.$el.querySelector('[data-testid="panel-search"]');
      if (input) input.focus();
    },
    onConfirmed() {
      this.identify = null;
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
      this.hits = null;
      this.uidHits = null;
      this.identify = null;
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
      if (this.ui.panelSearch !== '') this.applySearch(this.ui.panelSearch);
      this.$nextTick(this.measure);
    },
    // ---- 选择 / 单独查看 / 来源管理 ----
    onSelect({ artistId, selected, event }) {
      fetch(`/api/artists/${artistId}/selection`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ selected }),
      })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return this.refresh();
        })
        .catch(() => {
          // 保存失败如实回退控件并提示，不改持久状态（162 同口径）。
          if (event && event.target) event.target.checked = !selected;
          this.searchError = '勾选未保存';
        });
    },
    onSolo(artistId) {
      setViewingArtist(artistId);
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
      if (this.modalOpen) return; // 模态优先：Esc 只关模态（seq 126）
      this.$emit('close');
    },
    cancelLeave() {
      clearTimeout(this.leaveTimer);
    },
    scheduleLeave() {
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
