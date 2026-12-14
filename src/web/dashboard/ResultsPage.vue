<template>
  <!-- 341—431：S04「抓取成果」独立内页。
       341/357/396 层级：批次可信总览（随页面滚走，430）→ 画师搜索（独占一行）→ 来源筛选（下一行）
       → 新增画师提示区（列表内部）→ 画师成果分组（343 默认摘要、344/345 多开与独立收起）。
       342/346/347：画师分组顺序与参与集合由服务端给出，本组件不重排、不增列。
       348—361：搜索全部在服务端执行（先筛后分页），本组件只发送 q 并呈现。
       362—377：来源多选 OR + 文本 AND 由服务端组合；「全部来源」与具体来源互斥。
       378—384：会话态（来源/页码/搜索/展开/滚动）经 shell/store.js 保留；后台新增不打断阅读。
       385—429：新增画师逐人轻提示（NewArtistToasts）。 -->
  <div
    class="rp"
    data-testid="results-page"
    :data-page="data.page"
    :data-total="data.total"
    :data-page-count="data.pageCount"
  >
    <div ref="scroller" class="rp__scroll" data-testid="results-scroll">
      <!-- 219（SC03=A）：P 成果主展示层在批次总览之前，突出新增PID合计/新收录图片。 -->
      <PixivKpiCards :pixiv="data.overview.pixiv" />

      <BatchKpiCards
        :kpis="data.overview.kpis"
        :verified-at="data.overview.verifiedAt"
        :scope="data.overview.scope"
        :caliber="data.overview.caliber"
        :sources="data.overview.sources"
      />

      <!-- 358/370：搜索栏与来源筛选作为同一组合随滚动一起隐藏/重现（下滑隐藏、上滑立即重现）。 -->
      <div class="rp__toolbar" v-scroll-visibility="getScrollContainer" data-testid="results-toolbar">
        <ResultsSearchBar :value="ui.q" @input="onSearch" @clear="clearSearch" />
        <ResultsSourceFilter
          :options="sourceOptions"
          :selected="ui.sources || []"
          :all-selected="ui.allSources"
          @toggle="toggleSource"
          @select-all="selectAll"
        />
      </div>

      <!-- 385/388/409/410：提示事件接线集中在 toastListeners，计时语义在 useResultsToasts mixin。 -->
      <NewArtistToasts :toasts="toasts" v-on="toastListeners" />

      <div v-if="loading" class="rp__hint" data-testid="results-loading">{{ loadingLabel }}</div>
      <div v-else-if="searchEmpty" class="rp__empty" data-testid="results-search-empty">
        <span>{{ searchEmptyLabel }}</span>
        <button type="button" class="rp__clear" data-testid="results-empty-clear" @click="clearSearch">{{ clearLabel }}</button>
      </div>
      <div v-else-if="data.groups.length === 0" class="rp__empty" data-testid="results-empty">{{ emptyLabel }}</div>
      <ResultsArtistGroups
        v-else
        :groups="data.groups"
        :expanded="ui.expanded"
        :other-open="ui.otherOpen"
        :other-expanded="otherExpanded"
        @toggle-artist="toggleArtist"
        @toggle-other="toggleOther"
        @toggle-other-item="toggleOtherItem"
      />

      <!-- SUP-04/SUP-10：显示实际页码，任一有效页一次直达；页号越界由服务端钳到末页。 -->
      <div v-if="data.pageCount > 1" class="rp__pager" data-testid="results-pager">
        <button
          v-for="p in data.pageCount"
          :key="p"
          type="button"
          class="rp__page"
          :class="{ 'rp__page--on': p === data.page }"
          :data-testid="`results-page-${p}`"
          :aria-current="p === data.page ? 'page' : 'false'"
          @click="goPage(p)"
        >{{ p }}</button>
      </div>
    </div>
  </div>
</template>

<script>
import { localReadOptions } from '../shell/local-read.js';
import BatchKpiCards from './BatchKpiCards.vue';
import PixivKpiCards from './PixivKpiCards.vue';
import ResultsSearchBar from './ResultsSearchBar.vue';
import ResultsSourceFilter from './ResultsSourceFilter.vue';
import ResultsArtistGroups from './ResultsArtistGroups.vue';
import NewArtistToasts from './NewArtistToasts.vue';
import {
  RESULTS_EMPTY,
  RESULTS_LOADING,
  RESULTS_SEARCH_CLEAR,
  RESULTS_SEARCH_EMPTY,
  SOURCE_LABELS,
} from './labels.js';
import { createResultsToasts } from './useResultsToasts.js';
import {
  getResultsUi,
  getPanelUi,
  setDashboardScroll,
  onCrawlChanged,
  setResultsQuery,
  setResultsPage,
  toggleResultsSource,
  selectAllResultsSources,
  resetResultsExpanded,
  toggleResultsArtist,
  toggleResultsOther,
} from '../shell/store.js';
import { scrollVisibility } from '../shell/scroll-visibility.js';

function emptyData() {
  return {
    batchId: null,
    page: 1,
    total: 0,
    pageCount: 0,
    sourceOptions: [],
    // 243-04/SR-B06：首屏无数据时三项如实就位为未知态，交由 BatchKpiCards 显示未知文案。
    overview: { kpis: [], pixiv: null, verifiedAt: null, scope: null, caliber: null, sources: [] },
    groups: [],
  };
}

export default {
  name: 'ResultsPage',
  mixins: [createResultsToasts()],
  components: {
    BatchKpiCards, PixivKpiCards, ResultsSearchBar, ResultsSourceFilter, ResultsArtistGroups, NewArtistToasts,
  },
  directives: { scrollVisibility },
  data() {
    return {
      data: emptyData(),
      loading: true,
      otherExpanded: {}, // 338：画师内低频源子详情不跨画师继承（本页按 artistId 各自持有）
      requestSeq: 0,
      restorePending: null,
      loadingLabel: RESULTS_LOADING,
      emptyLabel: RESULTS_EMPTY,
      searchEmptyLabel: RESULTS_SEARCH_EMPTY,
      clearLabel: RESULTS_SEARCH_CLEAR,
    };
  },
  computed: {
    ui() {
      return getResultsUi();
    },
    // 362：候选来源来自真实登记（服务端只回已验收 active 来源）。
    sourceOptions() {
      return (this.data.sourceOptions ?? []).map((option) => ({
        key: option.key,
        label: SOURCE_LABELS[option.key] ?? option.key,
      }));
    },
    // 356：非空查询无匹配——在结果列表位置给出空态与可操作清空入口（不冒充批次无参与）。
    searchEmpty() {
      return this.ui.q.trim() !== '' && this.data.total === 0;
    },
    // 提示区五类事件到计时器动作的唯一接线表（模板一次性下发，不逐条散写事件名）。
    // 用「事件名→处理器」对建表：这些是组件事件名，不是会话态字段（R2C-04 只拦字段形态）。
    toastListeners() {
      return Object.fromEntries([
        ['locate', this.locate],
        ['hover', this.onToastHover],
        ['scroll', this.onToastScroll],
        ['drag-start', this.onToastDragStart],
        ['drag-end', this.onToastDragEnd],
      ]);
    },
  },
  created() {
    // SUP-08：会话内各页滚动位置（组件内存，不落 ui_pref、不跨重启；SUP-09 重启仍回第 1 页）。
    this.pageScrollTop = Object.create(null);
    this.pendingPageScroll = null;
  },
  mounted() {
    // 382：返回成果页先保持筛选并显示加载提示，待列表加载完成后再恢复原浏览位置。
    this.restorePending = this.readScrollState();
    this.load();
    this.offCrawl = onCrawlChanged(() => this.load({ background: true }));
    document.addEventListener('visibilitychange', this.onVisibility);
  },
  beforeDestroy() {
    if (this.offCrawl != null) this.offCrawl();
    document.removeEventListener('visibilitychange', this.onVisibility);
  },
  methods: {
    getScrollContainer() {
      return this.$refs.scroller ?? null;
    },
    readScrollState() {
      const state = getPanelUi().dashboardScroll.results;
      if (state == null) return null;
      if (typeof state === 'number') return { top: state, artistId: null };
      return { top: state.top ?? 0, artistId: state.artistId ?? null };
    },
    // 378/379/380：保存滚动位置与离开前正在浏览的画师（稳定身份，不记像素序号）。
    saveScroll() {
      const el = this.$refs.scroller;
      if (el == null) return;
      setDashboardScroll('results', { top: el.scrollTop, artistId: this.currentAnchor() });
    },
    restoreScroll() {
      this.restorePending = this.readScrollState();
      this.$nextTick(() => this.applyRestore());
    },
    currentAnchor() {
      const el = this.$refs.scroller;
      if (el == null) return null;
      for (const node of el.querySelectorAll('.rag__group[data-artist-id]')) {
        if (node.offsetTop >= el.scrollTop - 4) return Number(node.dataset.artistId);
      }
      return null;
    },
    applyRestore() {
      const pending = this.restorePending;
      if (pending == null || this.loading) return;
      const el = this.$refs.scroller;
      if (el == null) return;
      // 380：优先按稳定画师身份定位离开前正在浏览的画师；381：找不到时回到原位置（不直接跳顶）。
      const node = pending.artistId == null
        ? null
        : el.querySelector(`.rag__group[data-artist-id="${pending.artistId}"]`);
      el.scrollTop = node != null ? node.offsetTop : (pending.top ?? 0);
      this.restorePending = null;
    },
    // 383：后台刷新前记录阅读锚点，替换数据后把锚点画师拉回原位（B 前插入也不强带离）。
    keepAnchor(artistId) {
      if (artistId == null) return;
      const el = this.$refs.scroller;
      if (el == null || el.scrollTop <= 0) return;
      const node = el.querySelector(`.rag__group[data-artist-id="${artistId}"]`);
      if (node != null) el.scrollTop = node.offsetTop;
    },
    load({ background = false } = {}) {
      this.requestSeq += 1;
      const seq = this.requestSeq;
      if (!background) this.loading = true;
      const anchor = background ? this.currentAnchor() : null;
      const params = new URLSearchParams();
      if (!this.ui.allSources) params.set('sources', (this.ui.sources ?? []).join(','));
      if (this.ui.q.trim() !== '') params.set('q', this.ui.q.trim());
      params.set('page', String(this.ui.page));
      return fetch(`/api/dashboard/results?${params.toString()}`, localReadOptions())
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => {
          if (seq !== this.requestSeq) return; // 旧响应不得覆盖后来的筛选结果
          this.data = data;
          this.loading = false;
          this.syncToasts(data, background);
          this.$nextTick(() => {
            if (background) this.keepAnchor(anchor);
            else this.applyRestore();
            // SUP-08：翻/返页的滚动位置在数据重渲染后才落（loading 态会塌陷内容把 scrollTop 冲成 0）。
            if (this.pendingPageScroll != null) {
              const el = this.$refs.scroller;
              if (el != null) el.scrollTop = this.pendingPageScroll;
              this.pendingPageScroll = null;
            }
          });
        })
        .catch(() => {
          if (seq !== this.requestSeq) return;
          // 读取失败如实保留旧数据；不伪造空批次（本页无手动重试按钮，随 SSE/可见性重取）。
          this.loading = false;
        });
    },
    // 349：键入即时筛选（无回车）；清空即时恢复；顶部总览口径不随搜索变化（服务端保证）。
    onSearch(value) {
      setResultsQuery({ q: value, page: 1 });
      this.load();
    },
    clearSearch() {
      setResultsQuery({ q: '', page: 1 });
      this.load();
    },
    // 367/368：具体来源与「全部」互斥；取消最后一个具体来源自动回到「全部来源」。
    toggleSource(key) {
      toggleResultsSource(key);
      setResultsPage(1);
      this.load();
    },
    selectAll() {
      selectAllResultsSources();
      setResultsPage(1);
      this.load();
    },
    goPage(page) {
      if (page === this.ui.page) return;
      const el = this.$refs.scroller;
      if (el != null) this.pageScrollTop[this.ui.page] = el.scrollTop; // 记下离开页的真实位置
      // SUP-08：只在「前往未访问过的页」时置顶（无记录 → 0）；返回已访问过的页恢复其离开时位置，
      // 不强制定位到顶部（DECISION_LEDGER.md:100）。G357/G358/G359 不变。
      this.pendingPageScroll = this.pageScrollTop[page] ?? 0;
      setResultsPage(page);
      // SUP-08：翻页后该页此前展开的画师组全部收起（同页内 343/344/345 语义不变）。
      resetResultsExpanded();
      this.otherExpanded = {};
      this.load();
    },
    // 344/345：画师组多开；再次点击仅收起自身；359：搜索过滤不改展开态。
    toggleArtist(artistId) {
      toggleResultsArtist(artistId);
    },
    // 333/339：父组开合跨画师继承（单一会话值）。
    toggleOther() {
      toggleResultsOther();
    },
    // 336/337/338：子详情按画师各自持有，可同时展开；再次点击仅收起自身。
    toggleOtherItem({ artistId, key }) {
      const list = this.otherExpanded[artistId] ?? [];
      const index = list.indexOf(key);
      if (index >= 0) list.splice(index, 1);
      else list.push(key);
      this.$set(this.otherExpanded, artistId, list);
    },
    onVisibility() {
      if (document.visibilityState === 'hidden') {
        // 411-01/411-02/411-11：切页签／切应用／最小化 → 视图不可见即清除，返回不恢复、不续时。
        this.clearToasts();
        return;
      }
      if (document.visibilityState === 'visible') this.load({ background: true });
    },
  },
};
</script>

<style scoped>
.rp {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.rp__scroll {
  position: relative; /* 380/381：画师组 offsetTop 相对滚动容器 */
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
  max-height: var(--dash-body-max);
  overflow-y: auto;
}
/* 430/431：列向滚动容器内的区块按内容高度排布，不被 flex 收缩压扁
   （总览、搜索/筛选、提示区、分组、页号都随内容占位，溢出交给容器滚动）。 */
.rp__scroll > * {
  flex: 0 0 auto;
}
.rp__toolbar {
  display: flex;
  flex-direction: column;
  gap: 4px;
  /* 358/370：下滑隐藏、上滑立即重现；保持布局稳定（与 M3/M4 同一 sv-hidden 类）。 */
  transition: opacity var(--dash-motion) ease-out;
}
.rp__toolbar.sv-hidden {
  visibility: hidden;
}
.rp__hint,
.rp__empty {
  display: flex;
  align-items: center;
  gap: var(--dash-gap);
  font-size: var(--dash-control-size);
  opacity: 0.85;
  padding: var(--dash-gap) 0;
}
.rp__clear {
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  background: transparent;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 2px 8px;
  cursor: pointer;
}
.rp__pager {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: var(--dash-gap) 0;
}
.rp__page {
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  background: transparent;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 2px 8px;
  cursor: pointer;
}
.rp__page--on {
  border-color: var(--dash-primary);
  color: var(--dash-primary);
}
</style>
