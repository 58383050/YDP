<template>
  <CardPlane ref="plane" v-slot="entry" class="wf-grid" :class="{ 'justified-container': justified }"
    :style="gridStyle" data-testid="waterfall-masonry">
    <WaterfallCard
      :card="entry.card"
      :angle="rotationOf(entry.card)"
      :eager="entry.inViewport"
      :show-resolution="showResolution"
      :thumb-sample="thumbSample"
      @ctx="$emit('ctx', $event, entry.card)"
      @open="$emit('open', entry.card)"
      @download="$emit('download', $event)"
    />
  </CardPlane>
</template>

<script>
import CardPlane from './card-plane.js';
import WaterfallCard from './WaterfallCard.vue';
import { columnCount, visibleFlags, viewportGroups } from './layout-model.js';
import { gridWindow } from './grid-window.js';
import { rotationOf } from './rotation-model.js';
import tokens from '../shell/tokens.json';

const WF = tokens.waterfall;

export default {
  name: 'WaterfallMasonry',
  components: { WaterfallCard, CardPlane },
  props: {
    viewId: String,
    items: { type: Array, required: true },
    columns: { type: Number, default: null }, // null＝未设列数偏好（走断点表）
    layoutMode: { type: String, default: 'masonry' },
    justifiedBaseWidth: Number,
    showResolution: Boolean,
    thumbSample: Boolean,
  },
  data() {
    return { viewportWidth: window.innerWidth };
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
    layoutInput() {
      return { items: this.items, columns: this.cols, base: this.justified ? this.justifiedBaseWidth : null };
    },
    gridStyle() {
      const geometry = this.justified
        ? { '--jstf-w': this.justifiedBaseWidth, gap: `${this.gapPx}px` }
        : {
            display: 'grid',
            gridTemplateColumns: `repeat(${this.cols}, 1fr)`,
            columnGap: `${this.gapPx}px`,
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
  },
  watch: {
    layoutInput: 'measure',
    thumbSample() {
      this.signature = null;
      this.paint();
    },
  },
  mounted() {
    // @state-holder 当前实例持有布局、窗口和排程签名，随页面销毁释放。
    this.resize = new ResizeObserver(this.measure);
    this.resumeAfterActivate();
  },
  deactivated() {
    this.unbind();
  },
  beforeDestroy() {
    this.unbind();
  },
  methods: {
    rotationOf,
    resumeAfterActivate() {
      this.inactive = false;
      this.resize.observe(this.$el);
      window.addEventListener('resize', this.measure);
      window.addEventListener('scroll', this.paint, { passive: true });
      this.measure();
    },
    unbind() {
      this.inactive = true;
      this.resize.disconnect();
      window.removeEventListener('resize', this.measure);
      window.removeEventListener('scroll', this.paint);
    },
    // 重排前记录跨顶边卡片内的相对位置。新位置可能完全落在旧窗口之外。
    anchor() {
      if (!window.scrollY) return null;
      const top = this.scrollTop - this.gridTop;
      const [index] = this.layout.intersect(top, top + window.innerHeight);
      if (index == null) return null;
      const box = this.layout.boxes[index];
      return { index, offset: (top - box.top) / box.height };
    },
    canExtend(input, width) {
      const prev = this.input;
      return prev && this.width === width && prev.base === input.base && prev.columns === input.columns
        && prev.items.length <= input.items.length
        && prev.items.every((card, i) => card.resolution === input.items[i].resolution);
    },
    measure() {
      if (this.inactive) return;
      this.viewportWidth = window.innerWidth;
      const input = this.layoutInput;
      const rect = this.$el.getBoundingClientRect();
      this.gridTop = rect.top + window.scrollY;
      if (this.input !== input || this.width !== rect.width) {
        const anchor = this.input?.items === input.items ? this.anchor() : null;
        if (!this.canExtend(input, rect.width)) {
          this.layout = gridWindow({
            columns: input.columns, base: input.base, width: rect.width,
            gap: this.gapPx, placeholder: WF.placeholderSpanPx,
          });
        }
        this.input = input;
        this.width = rect.width;
        this.$el.style.height = this.layout.append(input.items) + 'px';
        this.signature = null;
        if (anchor) {
          const box = this.layout.boxes[anchor.index];
          const dy = Math.min(box.height - 1, anchor.offset * box.height);
          window.scrollTo(0, this.gridTop + box.top + dy);
        }
      }
      this.paint();
    },
    centerWork(workId) {
      if (this.inactive) return;
      const index = this.items.findIndex(card => card.workId === workId);
      if (index < 0) return;
      const box = this.layout.boxes[index];
      window.scrollTo(0, this.gridTop + box.top + (box.height - window.innerHeight) / 2);
      this.paint();
    },
    paint() {
      if (this.inactive) return;
      this.scrollTop = window.scrollY;
      // 提示条显隐可能只改变网格的文档位置，不改变宽高。
      const viewTop = -this.$el.getBoundingClientRect().top;
      this.gridTop = this.scrollTop - viewTop;
      const viewHeight = window.innerHeight;
      const { boxes, intersect } = this.layout;
      const indices = intersect(viewTop - viewHeight, viewTop + 2 * viewHeight);
      const spaces = indices.map(i => boxes[i]);
      const visible = visibleFlags(spaces, { viewTop, viewHeight, bufferScreens: 0 });
      const signature = indices.map((n, i) => visible[i] ? n + 1 : -n - 1).join(',');
      if (this.signature === signature) return;
      this.signature = signature;
      this.$refs.plane.show(this.items, boxes, indices, visible, this.layoutInput.base);
      if (!this.items.length) return;
      const groups = viewportGroups(this.items, boxes, { viewTop, viewHeight, indices });
      const schedule = JSON.stringify([this.viewId, this.thumbSample, groups.visible, groups.imminent]);
      if (schedule === this.lastSchedule) return;
      this.lastSchedule = schedule;
      this.$emit('viewport', groups);
    },
  },
};
</script>

<style scoped>
.wf-grid {
  position: relative;
  overflow-anchor: none;
}
.wf-grid ::v-deep .wf-grid__item {
  position: absolute;
}
.justified-container ::v-deep .wf-grid__item {
  width: calc(1px * var(--jstf-w) * var(--jstf-width-ratio));
  height: calc(1px * var(--jstf-w) * var(--jstf-height-ratio));
}
</style>
