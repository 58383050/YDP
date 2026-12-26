<template>
  <!-- B05 M2 多列布局（方案 §6.1/§8.1 [选择] P2：CSS Grid 比例跨度——L64 .mm-masonry 同式，
       间距唯一权威 tokens.waterfall.cardGapPx=8（P12），列数单一设置（seq 697）。
       GM-197：只渲染可见附近卡片——窗口外条目以同跨度占位元素保持滚动高度（不假窗口）。
       放置与可见判定按列内实际累计偏移（layout-model:placeColumns/visibleFlags，L1197—1260 同口径）。 -->
  <div ref="grid" class="wf-grid" :class="{ 'justified-container': justified }" :style="gridStyle" data-testid="waterfall-masonry">
    <div
      v-for="entry in layout"
      :key="cardInstanceKey(entry.card)"
      class="wf-grid__item"
      :style="itemStyle(entry)"
      :data-work-id="entry.card.workId"
      :data-page-key="entry.card.pageKey ?? 'single'"
      :data-resolution="entry.card.resolution ?? ''"
      :data-cluster="entry.card.clusterId == null ? null : 'true'"
      :data-testid="'waterfall-item-' + entry.card.workId"
    >
      <WaterfallCard
        v-if="entry.rendered"
        :card="entry.card"
        :angle="angleOf(entry.card)"
        :eager="entry.inViewport"
        :show-resolution="showResolution"
        :thumb-sample="thumbSample"
        @ctx="$emit('ctx', $event, entry.card)"
        @open="$emit('open', entry.card)"
        @download="$emit('download', $event)"
      />
    </div>
  </div>
</template>

<script>
import WaterfallCard from './WaterfallCard.vue';
import { cardInstanceKey } from './card-identity.js';
import { columnCount, columnWidth, cardSpan, placeColumns, placeJustified, visibleFlags, viewportGroups } from './layout-model.js';
import { rotationOf } from './rotation-model.js';
import tokens from '../shell/tokens.json';

const WF = tokens.waterfall;

export default {
  name: 'WaterfallMasonry',
  components: { WaterfallCard },
  props: {
    items: { type: Array, required: true },
    columns: { type: Number, default: null }, // null＝未设列数偏好（走断点表）
    layoutMode: { type: String, default: 'masonry' },
    justifiedBaseWidth: Number,
    showResolution: Boolean,
    thumbSample: Boolean,
  },
  data() {
    return { viewportWidth: 0, viewportHeight: 0, gridWidth: 0, scrollTop: 0, gridTop: 0 };
  },
  computed: {
    gapPx() {
      return WF.cardGapPx;
    },
    cols() {
      return columnCount(this.columns, this.viewportWidth || window.innerWidth);
    },
    justified() {
      return this.layoutMode === 'justified';
    },
    layoutPreference() {
      return this.justified ? `justified:${this.justifiedBaseWidth}` : `masonry:${this.columns}`;
    },
    gridStyle() {
      const geometry = this.justified
        ? { '--jstf-w': this.justifiedBaseWidth, gap: `${this.gapPx}px` }
        : {
            display: 'grid',
            gridTemplateColumns: `repeat(${this.cols}, 1fr)`,
            columnGap: `${this.gapPx}px`,
            gridAutoRows: '1px',
          };
      return {
        ...geometry,
        '--wf-radius': `${WF.cardRadiusPx}px`,
        '--wf-card-bg': WF.cardBackground,
        '--wf-mask': WF.maskBackground,
        '--wf-mask-light': WF.maskBackgroundLight,
        '--wf-mask-text': WF.maskTextColor,
        '--wf-status-success': WF.statusSuccess,
        '--wf-status-exists': WF.statusExists,
        '--wf-status-inactive': WF.statusInactive,
        '--wf-status-failure': WF.statusFailure,
        '--wf-status-pending': WF.statusPending,
        '--wf-status-text': WF.statusText,
        '--wf-pill-radius': `${tokens.layout.pillRadiusPx}px`,
      };
    },
    // 比例基准＝实测卡宽：网格宽已在 measure() 里取元素实宽（页面左右内边距、滚动条都已扣除），
    // 1fr 分配后按列间距均分即真实列宽；首帧（mounted 前无元素可测）按窗口宽同式求，挂载后纠正。
    colWidth() {
      return columnWidth(this.gridWidth || window.innerWidth, this.cols, this.gapPx);
    },
    spans() {
      return this.items.map((card) => cardSpan(card.resolution, this.colWidth, this.gapPx, WF.placeholderSpanPx));
    },
    // 每张卡的列号与列内实际上下沿（不按平均高度估算——长图跨屏也不会被误删）。
    spaces() {
      if (this.justified) {
        return placeJustified(this.items.map(({ resolution }) => resolution),
          this.gridWidth || window.innerWidth, this.justifiedBaseWidth, this.gapPx, WF.placeholderSpanPx);
      }
      return placeColumns(this.spans, this.cols);
    },
    layout() {
      const viewTop = this.scrollTop - this.gridTop;
      const viewHeight = this.viewportHeight || window.innerHeight;
      const flags = visibleFlags(this.spaces, { viewTop, viewHeight });
      return this.items.map((card, i) => ({
        card,
        box: this.spaces[i],
        rendered: flags[i],
        inViewport: this.spaces[i].bottom > viewTop && this.spaces[i].top < viewTop + viewHeight,
      }));
    },
  },
  watch: {
    layoutPreference() {
      this.keepViewportAnchor();
    },
    layout() {
      this.emitViewport();
    },
  },
  mounted() {
    this.lastViewportSig = '';
    this.measure();
    this.emitViewport();
    this.bindListeners();
  },
  deactivated() {
    this.inactive = true;
    this.unbindListeners();
  },
  beforeDestroy() {
    this.unbindListeners();
  },
  methods: {
    cardInstanceKey,
    resumeAfterActivate() {
      this.inactive = false;
      this.measure();
      this.bindListeners();
    },
    bindListeners() {
      if (this.listening) return;
      this.listening = true;
      window.addEventListener('resize', this.measure);
      window.addEventListener('scroll', this.measure, { passive: true });
    },
    unbindListeners() {
      if (!this.listening) return;
      this.listening = false;
      window.removeEventListener('resize', this.measure);
      window.removeEventListener('scroll', this.measure);
    },
    keepViewportAnchor() {
      if (window.scrollY === 0) return;
      let anchor;
      let previous;
      for (const child of this.$refs.grid.children) {
        const box = child.getBoundingClientRect();
        if (box.bottom <= 0 || box.top >= window.innerHeight || (previous && box.top >= previous.top)) continue;
        anchor = child;
        previous = box;
        if (box.top <= 0) break;
      }
      if (!anchor) return;
      this.$nextTick(() => {
        if (!anchor.isConnected) return;
        const current = anchor.getBoundingClientRect();
        // 跨过视口顶边时保留卡片内的相对位置，避免缩短后的卡片被完全滚出。
        const targetTop = previous.top < 0
          ? Math.max(1 - current.height, previous.top * current.height / previous.height)
          : Math.min(previous.top, window.innerHeight - 1);
        window.scrollBy(0, current.top - targetTop);
      });
    },
    measure() {
      if (this.inactive) return;
      this.viewportWidth = window.innerWidth;
      this.viewportHeight = window.innerHeight;
      this.scrollTop = window.scrollY;
      // 网格实宽＝比例基准（不含页面内边距）；网格顶在文档中的位置供可见判定用（同量纲）。
      if (this.$refs.grid) {
        const rect = this.$refs.grid.getBoundingClientRect();
        this.gridWidth = rect.width;
        this.gridTop = rect.top + window.scrollY;
      }
    },
    // 显式放置：列＝placeColumns 的最短列，行起点＝列内累计偏移（1px 行高，偏移即行号）。
    itemStyle(entry) {
      const { width, height, column, top, bottom } = entry.box;
      if (this.justified) {
        return {
          '--jstf-width-ratio': (Math.floor(width * 64) / 64) / this.justifiedBaseWidth,
          '--jstf-height-ratio': height / this.justifiedBaseWidth,
        };
      }
      return {
        gridColumn: column + 1,
        gridRowStart: top + 1,
        gridRowEnd: `span ${bottom - top}`,
        marginBottom: this.gapPx + 'px',
      };
    },
    angleOf(card) {
      return rotationOf(card);
    },
    emitViewport() {
      if (this.items.length === 0 || this.viewportHeight <= 0) return;
      const groups = viewportGroups(this.items, this.spaces, {
        viewTop: this.scrollTop - this.gridTop,
        viewHeight: this.viewportHeight,
        renderedFlags: this.layout.map((e) => e.rendered),
      });
      const sig = JSON.stringify(groups);
      if (sig === this.lastViewportSig) return;
      this.lastViewportSig = sig;
      this.$emit('viewport', groups);
    },
  },
};
</script>

<style scoped>
.justified-container {
  display: flex;
  flex-wrap: wrap;
}
.justified-container > .wf-grid__item {
  flex: none;
  width: calc(1px * var(--jstf-w) * var(--jstf-width-ratio));
  height: calc(1px * var(--jstf-w) * var(--jstf-height-ratio));
}
</style>
