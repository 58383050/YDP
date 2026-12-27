<template>
  <!-- seq 122/1007：画师列表右侧内边缘的纵向快速定位轨道与可拖动滑块。
       滚动对象仅是侧栏内列表容器；轨道高度＝列表可视高度，滑块长度按真实
       clientHeight/scrollHeight 比例（下限 40px），拖动与点击都只改列表 scrollTop，
       不改勾选、不重排、不切瀑布流、不发任务。命中面 14px 与可视宽 8px/悬停 12px 分离。 -->
  <div
    ref="track"
    class="fast-track"
    :style="trackStyle"
    data-testid="fast-track"
    :data-thumb-height="thumbHeight"
    @pointerdown.prevent="onTrackDown"
  >
    <div
      class="fast-track__thumb"
      :style="thumbStyle"
      data-testid="fast-track-thumb"
      @pointerdown.stop.prevent="onThumbDown"
    ></div>
    <!-- 名称排序拖动时的首位字符浮窗（右上跟随）；非英文字母/数字开头不显示，非名称排序不显示。
         与轨道同根：Vue 2 单根约束下不另立兄弟节点（浮窗 position:fixed，不参与轨道布局，
         pointer-events:none 不影响轨道命中）。 -->
    <div
      v-if="tooltip !== ''"
      class="fast-track__tooltip"
      :style="tooltipStyle"
      data-testid="fast-track-tooltip"
    >{{ tooltip }}</div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';

const FS = tokens.fastScroll;
const C = tokens.colors;
const MOTION_MS = tokens.layout.motionMs;

// 只显示 ASCII 数字/字母（按现有有效显示名称首字符，不做拼音/罗马音/翻译）。
const ALNUM = /^[0-9A-Za-z]/;

export default {
  name: 'FastScroll',
  props: {
    scrollTop: { type: Number, default: 0 },
    scrollHeight: { type: Number, default: 0 },
    clientHeight: { type: Number, default: 0 },
    sortMode: { type: String, default: 'name' },
    firstVisibleName: { type: String, default: '' },
  },
  data() {
    return { dragging: false, pointer: { x: 0, y: 0 } };
  },
  computed: {
    // G-CAND-129：浅色与暗色两套滑块配色都在 tokens 里表示一次；主题读取点唯一＝
    // $vuetify.theme.dark（与 SourceButtons.vue 同一既有范式，不另设第二宿主）。
    dark() {
      return this.$vuetify.theme.dark === true;
    },
    maxScroll() {
      return Math.max(0, this.scrollHeight - this.clientHeight);
    },
    trackHeight() {
      return this.clientHeight;
    },
    thumbHeight() {
      const { trackHeight, scrollHeight, clientHeight } = this;
      if (scrollHeight <= 0) return trackHeight;
      const ratio = (trackHeight * clientHeight) / scrollHeight;
      return Math.min(trackHeight, Math.max(FS.thumbMinPx, ratio));
    },
    thumbTop() {
      const span = this.trackHeight - this.thumbHeight;
      if (span <= 0 || this.maxScroll <= 0) return 0;
      return (Math.min(this.scrollTop, this.maxScroll) / this.maxScroll) * span;
    },
    trackStyle() {
      const palette = this.dark ? C.dark : C.light;
      return {
        width: `${FS.hitWidthPx}px`,
        '--fs-thumb-w': `${FS.thumbWidthPx}px`,
        '--fs-thumb-hover-w': `${FS.hoverWidthPx}px`,
        // 轨道底色＝侧栏 surface（tokens.colors.*.surface，G-CAND-129 已批准），
        // 与 .artist-panel 同源 token：轨道不引入第二套背景色。
        '--fs-track-bg': palette.surface,
        '--fs-thumb-bg': this.dark ? FS.thumb.dark : FS.thumb.light,
        '--fs-thumb-hover-bg': this.dark ? FS.thumb.darkHover : FS.thumb.lightHover,
        '--fs-radius': `${FS.radiusPx}px`,
        // 过渡时长唯一表示：tokens.layout.motionMs（G-CAND-527/422 锁定 150ms ease-out）。
        '--fs-motion': `${MOTION_MS}ms`,
        '--fs-tip-bg': palette.text,
        '--fs-tip-fg': palette.background,
      };
    },
    thumbStyle() {
      return { height: `${this.thumbHeight}px`, transform: `translateY(${this.thumbTop}px)` };
    },
    tooltip() {
      if (!this.dragging || this.sortMode !== 'name') return '';
      return ALNUM.test(this.firstVisibleName) ? this.firstVisibleName.charAt(0).toUpperCase() : '';
    },
    tooltipStyle() {
      const margin = 14;
      const x = Math.max(margin, Math.min(this.pointer.x + margin, window.innerWidth - margin - 24));
      const y = Math.max(margin, this.pointer.y - margin - 12);
      return { left: `${x}px`, top: `${y}px` };
    },
  },
  methods: {
    scrollToTop(top) {
      const next = Math.max(0, Math.min(top, this.maxScroll));
      this.$emit('scroll', next);
    },
    onThumbDown(event) {
      this.dragging = true;
      this.pointer = { x: event.clientX, y: event.clientY };
      this.startY = event.clientY;
      this.startTop = this.thumbTop;
      window.addEventListener('pointermove', this.onDragMove);
      window.addEventListener('pointerup', this.onDragEnd);
      // 取消/失焦也走同一个结束函数：不留半开拖动状态与残留监听。
      window.addEventListener('pointercancel', this.onDragEnd);
      window.addEventListener('blur', this.onDragEnd);
    },
    onDragMove(event) {
      if (!this.dragging) return;
      this.pointer = { x: event.clientX, y: event.clientY };
      const span = this.trackHeight - this.thumbHeight;
      if (span <= 0) return;
      const next = Math.max(0, Math.min(this.startTop + (event.clientY - this.startY), span));
      this.scrollToTop((next / span) * this.maxScroll);
    },
    // 拖动结束的唯一出口（pointerup / pointercancel / 窗口失焦 / 组件销毁共用）。
    onDragEnd() {
      this.dragging = false;
      window.removeEventListener('pointermove', this.onDragMove);
      window.removeEventListener('pointerup', this.onDragEnd);
      window.removeEventListener('pointercancel', this.onDragEnd);
      window.removeEventListener('blur', this.onDragEnd);
    },
    // 点击滑块所属的空白轨道：按点击位置相对轨道的比例定位（不是翻一屏）。
    onTrackDown(event) {
      const rect = this.$refs.track.getBoundingClientRect();
      const ratio = (event.clientY - rect.top) / rect.height;
      const span = this.trackHeight - this.thumbHeight;
      const top = Math.max(0, Math.min(ratio * this.trackHeight - this.thumbHeight / 2, span));
      this.scrollToTop(span === 0 ? 0 : (top / span) * this.maxScroll);
    },
  },
  beforeDestroy() {
    this.onDragEnd();
  },
};</script>

<style scoped>
.fast-track {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 2;
  background: var(--fs-track-bg);
  cursor: pointer;
  touch-action: none;
}
.fast-track__thumb {
  position: absolute;
  left: 50%;
  width: var(--fs-thumb-w);
  margin-left: calc(var(--fs-thumb-w) / -2);
  border-radius: var(--fs-radius);
  background: var(--fs-thumb-bg);
  cursor: grab;
  transition: width var(--fs-motion) ease-out, margin-left var(--fs-motion) ease-out, background var(--fs-motion) ease-out;
}
.fast-track:hover .fast-track__thumb {
  width: var(--fs-thumb-hover-w);
  margin-left: calc(var(--fs-thumb-hover-w) / -2);
  background: var(--fs-thumb-hover-bg);
}
.fast-track__tooltip {
  position: fixed;
  z-index: 10;
  padding: 2px 6px;
  font-size: var(--ap-control-size);
  color: var(--fs-tip-fg);
  background: var(--fs-tip-bg);
  border-radius: 3px;
  pointer-events: none;
}
</style>
