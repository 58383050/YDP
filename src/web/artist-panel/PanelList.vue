<template>
  <!-- 列表结果区：滚动位置/显隐测量/按画师 ID 定位在本组件内闭合（seq 122/506/513）；
       通知、回执、候选区、空态、快速定位轨随滚动容器同处（seq 196/513）。
       检索、异常筛选与浮层宿主语义留在 ArtistPanel。 -->
  <div class="artist-panel__body-wrap">
    <div
      ref="scroller"
      class="artist-panel__body"
      data-testid="panel-list"
      @scroll.passive="onScroll"
      @keydown="onKeydown"
    >
      <!-- seq 196：一次性清零提示固定在当前可见结果区最上端，3 秒后自动消失；不滚动到首行、不抢焦点。 -->
      <div v-if="noticeText" class="artist-panel__notice" data-testid="exception-notice" role="status">{{ noticeText }}</div>
      <!-- seq 513：新增回执不遮挡列表、不自动滚动；仅点击「查看画师」才按稳定画师 ID 定位。 -->
      <div v-if="added" class="artist-panel__receipt" data-testid="added-receipt">
        <span>已添加 {{ added.name }}</span>
        <button type="button" class="artist-panel__link" data-testid="added-view" @click="$emit('view-added')">查看画师</button>
        <span v-if="miss" class="artist-panel__hint" data-testid="added-miss">该画师不在当前筛选结果中</span>
      </div>
      <SearchCandidates
        v-if="identify"
        :result="identify"
        :import-candidate="importCandidate"
        :targets="bindingTargets"
        @associate="$emit('associate', $event)"
        @close="$emit('close-candidates')"
        @confirmed="$emit('confirmed')"
      />
      <div class="artist-panel__rows" data-testid="artist-rows">
        <ArtistRow
          v-for="entry in entries"
          :key="entry.rowKey"
          :entry="entry"
          :selected="pending[entry.artistId]?.selected ?? (entry.selected === true)"
          :solo="entry.artistId === ui.viewingArtistId"
          :popover-open="entry.artistId === ui.panelPopover"
          @select="onRowSelect"
          @solo="$emit('solo', $event)"
          @new-site="$emit('new-site', $event)"
          @society="$emit('society', $event)"
          @manage="$emit('manage', $event)"
          @other="$emit('other', $event)"
          @rescan-menu="$emit('rescan-menu', $event)"
        />
      </div>
    </div>
    <EmptyState
      v-if="entries.length === 0"
      :state="emptyState"
      :mode="ui.panelMode"
      :term="appliedTerm"
      :has-artists="hasArtists"
      :error-text="errorText"
      @clear="$emit('clear')"
      @retry="$emit('retry')"
      @focus-search="$emit('focus-search')"
    />
    <FastScroll
      v-if="canScroll"
      :scroll-top="scrollTop"
      :scroll-height="scrollHeight"
      :client-height="clientHeight"
      :sort-mode="ui.panelSort"
      :first-visible-name="firstVisibleName"
      @scroll="scrollTo"
    />
  </div>
</template>

<script>
// 画师侧栏列表结果区（ArtistPanel 的子组件，与 ArtistRow/EmptyState/FastScroll 同级风格）：
// 负责滚动容器的几何与定位——测量（seq 122）、方向显隐上报（seq 506）、按稳定画师 ID 定位
// （seq 513）、会话态滚动位置恢复（§6.4）。检索/异常/浮层宿主语义在 ArtistPanel，
// 行数据派生在 panel-model.js；本组件只持有滚动几何这一项职责。
import tokens from '../shell/tokens.json';
import { getPanelUi, setPanelScroll } from '../shell/store.js';
import { resolveKey } from '../shell/hotkeys.js';
import { rangeIds, selectableIds } from './panel-selection.js';
import ArtistRow from './ArtistRow.vue';
import EmptyState from './EmptyState.vue';
import FastScroll from './FastScroll.vue';
import SearchCandidates from './SearchCandidates.vue';

const L = tokens.layout;

export default {
  name: 'PanelList',
  components: { ArtistRow, EmptyState, FastScroll, SearchCandidates },
  props: {
    entries: { type: Array, default: () => [] },
    ui: { type: Object, required: true },
    noticeText: { type: String, default: '' },
    added: { type: Object, default: null },
    miss: { type: Boolean, default: false },
    identify: { type: Object, default: null },
    importCandidate: Function,
    bindingTargets: { type: Array, required: true },
    emptyState: { type: String, default: 'ready' },
    hasArtists: { type: Boolean, default: false },
    appliedTerm: { type: String, default: '' },
    errorText: { type: String, default: '' },
  },
  data() {
    return {
      // @state-holder 只在写入及刷新期间保护本次点击，旧面板响应不能改回勾选框。
      pending: {},
      scrollTop: 0,
      scrollHeight: 0,
      clientHeight: 0,
      firstVisibleName: '',
    };
  },
  computed: {
    canScroll() {
      return this.scrollHeight > this.clientHeight + 1;
    },
  },
  created() {
    // 连选锚点在本组件内唯一持有（不放进 store：只有本列表消费）。
    this.anchorId = null;
  },
  mounted() {
    this.$nextTick(() => {
      this.measure();
      // §6.4 滚动位置是会话态：重开面板按上次位置恢复（不新建持久化恢复功能）。
      this.$refs.scroller.scrollTop = this.ui.panelScroll;
      this.onScroll();
    });
  },
  methods: {
    // Ctrl+A 全选当前筛选结果（entries 中全部可选画师行，不限视口内已渲染行）。
    onKeydown(event) {
      const { action, handled } = resolveKey('list', event);
      if (!handled || action !== 'list.selectAll') return;
      event.preventDefault();
      const artistIds = selectableIds(this.entries);
      if (artistIds.length === 0) return;
      this.$emit('select-batch', { artistIds, selected: true });
    },
    // 唯一分流：Shift＝锚点连选；Ctrl＝单项切换；其余（含键盘 Space）＝单项原行为。
    // 每次动作结束后锚点前移到本次目标行（seq 85「连选两次第二次起点＝第一次目标」）。
    onRowSelect(payload) {
      if (payload.shiftKey) {
        const range = rangeIds(selectableIds(this.entries), this.anchorId, payload.artistId);
        this.anchorId = payload.artistId;
        if (range.length === 0) return;
        this.$emit('select-batch', { artistIds: range, selected: true });
        return;
      }
      const { artistId, selected } = payload;
      this.anchorId = artistId;
      const request = { selected };
      this.$set(this.pending, artistId, request);
      this.$emit('select', {
        artistId, selected,
        settled: () => {
          if (this.pending[artistId] === request) this.$delete(this.pending, artistId);
        },
      });
    },
    measure() {
      const el = this.$refs.scroller;
      if (!el) return;
      this.scrollHeight = el.scrollHeight;
      this.clientHeight = el.clientHeight;
      this.scrollTop = el.scrollTop;
      this.updateFirstVisibleName();
    },
    onScroll() {
      const el = this.$refs.scroller;
      if (!el) return;
      const top = el.scrollTop;
      const delta = top - this.scrollTop;
      this.scrollTop = top;
      this.scrollHeight = el.scrollHeight;
      this.clientHeight = el.clientHeight;
      setPanelScroll(top);
      // seq 506：只处理本列表真实方向；向下超过 1 个间距收起、向上即刻显露，顶部始终显露。
      // 方向判定所需的前值仍以本组件 scrollTop 为准，显隐结果经 scrolled 交给宿主应用。
      this.$emit('scrolled', { top, delta });
      this.updateFirstVisibleName();
    },
    scrollTo(top) {
      const el = this.$refs.scroller;
      if (!el) return;
      el.scrollTop = top;
      this.onScroll();
    },
    focusArtist(artistId) {
      const el = this.$refs.scroller.querySelector(`[data-testid="artist-row-a${artistId}"]`);
      if (!el) return false;
      this.$refs.scroller.scrollTop = Math.max(0, el.offsetTop - L.gapPx);
      this.onScroll();
      return true;
    },
    scrollerRect() {
      return this.$refs.scroller.getBoundingClientRect();
    },
    updateFirstVisibleName() {
      const body = this.$refs.scroller.getBoundingClientRect();
      const rows = this.$refs.scroller.querySelectorAll('[data-name]');
      this.firstVisibleName = '';
      for (const row of rows) {
        if (row.getBoundingClientRect().bottom > body.top + 1) {
          this.firstVisibleName = row.dataset.name;
          break;
        }
      }
    },
  },
};
</script>

<style scoped>
.artist-panel__body-wrap {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
}
.artist-panel__body {
  position: absolute;
  inset: 0;
  overflow-y: auto;
  overflow-x: hidden;
  /* 与冻结原件全局「::-webkit-scrollbar{width:0}」一致：可见滚动条由右缘快速定位轨道承担。 */
  scrollbar-width: none;
}
.artist-panel__body::-webkit-scrollbar {
  width: 0;
}
.artist-panel__notice {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: var(--ap-gap);
  font-size: var(--ap-control-size);
  background: var(--ap-bg);
  border-bottom: 1px solid var(--ap-border);
}
.artist-panel__receipt {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ap-gap);
  padding: var(--ap-gap);
  font-size: var(--ap-control-size);
  border-bottom: 1px solid var(--ap-border);
}
.artist-panel__link,
.artist-panel__hint {
  font: inherit;
  font-size: var(--ap-control-size);
}
.artist-panel__link {
  padding: 0;
  color: inherit;
  border: 0;
  background: transparent;
  text-decoration: underline;
  cursor: pointer;
}
</style>
