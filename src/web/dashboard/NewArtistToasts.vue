<template>
  <!-- 385—429：成果列表内部、来源筛选下方的新增画师轻提示区（396）。
       385/387：每位真实新增画师一条独立可点提示，不合并人数、不弹窗。
       388/389/390/409/410：逐条 5 秒生命期，悬停暂停该条、区滚动暂停全部（计时在 useToastTimers）。
       397/398/399/400/401/402/403/404/405：按加入先后追加在下方、限高内部滚动、最多完整 3 条、
       收缩/隐藏与 150ms Ease-out 过渡。
       406/416—419/429：自定义细滚动条（可视 5px、悬停 8px、命中 14px、最短 32px、轨道预留 14px）。
       414：本区随成果列表自然滚动，不参与搜索栏/来源筛选的显隐。 -->
  <transition name="nat">
    <div v-if="toasts.length > 0" class="nat" data-testid="new-artist-toasts" :style="cssVars">
      <div
        ref="list"
        class="nat__list"
        data-testid="new-artist-toast-list"
        :style="{ maxHeight: `${listMaxHeight}px` }"
        @scroll="onScroll"
      >
        <transition-group name="toast" tag="div" class="nat__items">
          <ToastItem
            v-for="toast in toasts"
            :key="toast.artistId"
            :toast="toast"
            @locate="$emit('locate', toast)"
            @hover="(on) => onHover(toast.artistId, on)"
          />
        </transition-group>
      </div>
      <div
        v-if="overflow"
        class="nat__track"
        data-testid="new-artist-toast-track"
        :style="{ height: `${trackHeight}px` }"
      >
        <div
          class="nat__thumb"
          data-testid="new-artist-toast-thumb"
          :style="{ top: `${thumbTop}px`, height: `${thumbHeight}px` }"
          @mousedown.stop.prevent="startDrag"
        ></div>
      </div>
    </div>
  </transition>
</template>

<script>
import ToastItem from './toast/ToastItem.vue';
import tokens from '../shell/tokens.json';

const GAP = 4;
const MAX_VISIBLE = tokens.results.toastMaxVisible;

export default {
  name: 'NewArtistToasts',
  components: { ToastItem },
  props: {
    toasts: { type: Array, default: () => [] }, // [{ artistId, name, failed }]
  },
  data() {
    return {
      overflow: false,
      trackHeight: 0,
      thumbHeight: 0,
      thumbTop: 0,
      dragStartY: 0,
      dragStartTop: 0,
      dragging: false,
      anchorState: null,
    };
  },
  computed: {
    // 398/399/401/428：最多完整 3 条；不足 3 条时高度贴合实际内容（随内容收缩）。
    listMaxHeight() {
      const count = Math.min(this.toasts.length, MAX_VISIBLE);
      return count * tokens.results.toastHeightPx + Math.max(0, count - 1) * GAP;
    },
    cssVars() {
      return {
        '--toast-h': `${tokens.results.toastHeightPx}px`,
        '--toast-track': `${tokens.results.toastTrackPx}px`,
        '--toast-thumb': `${tokens.results.toastThumbPx}px`,
        '--toast-thumb-hover': `${tokens.results.toastThumbHoverPx}px`,
        '--toast-thumb-hit': `${tokens.results.toastThumbHitPx}px`,
        '--toast-thumb-min': `${tokens.results.toastThumbMinPx}px`,
      };
    },
  },
  watch: {
    toasts() {
      this.$nextTick(() => this.measure());
    },
  },
  // 400/407/408/428：提示增删前后保持「当前阅读的那条」在容器内的可见位置。
  // 上方条目被移除时按锚点补偿滚动量；锚点自身消失时由下方紧邻有效条目接替，无则回退到上方最近一条。
  beforeUpdate() {
    this.anchorState = this.readAnchor();
  },
  mounted() {
    this.$nextTick(() => this.measure());
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(() => this.measure());
      this.observer.observe(this.$refs.list);
    }
  },
  updated() {
    this.measure();
    this.restoreAnchor();
  },
  beforeDestroy() {
    if (this.observer != null) this.observer.disconnect();
    document.removeEventListener('mousemove', this.onDrag);
    document.removeEventListener('mouseup', this.endDrag);
  },
  methods: {
    readAnchor() {
      const el = this.$refs.list;
      if (el == null) return null;
      const nodes = [...el.querySelectorAll('[data-toast-id]')];
      if (nodes.length === 0) return null;
      const top = el.getBoundingClientRect().top;
      const node = nodes.find((item) => item.getBoundingClientRect().bottom > top + 1) ?? nodes[nodes.length - 1];
      return {
        id: Number(node.dataset.toastId),
        delta: node.getBoundingClientRect().top - top,
        order: nodes.map((item) => Number(item.dataset.toastId)),
      };
    },
    restoreAnchor() {
      const state = this.anchorState;
      this.anchorState = null;
      const el = this.$refs.list;
      if (state == null || el == null) return;
      const present = new Set(this.toasts.map((toast) => toast.artistId));
      let id = state.id;
      if (!present.has(id)) {
        const index = state.order.indexOf(id);
        const after = state.order.slice(index + 1).find((item) => present.has(item));
        const before = state.order.slice(0, index).reverse().find((item) => present.has(item));
        id = after ?? before ?? null;
      }
      if (id == null) return;
      const node = el.querySelector(`[data-toast-id="${id}"]`);
      if (node == null) return;
      const delta = node.getBoundingClientRect().top - el.getBoundingClientRect().top;
      if (Math.abs(delta - state.delta) < 1) return;
      el.scrollTop += delta - state.delta;
    },
    // 406：仅真实溢出时显示滚动条（不是按条数机械判断）。
    measure() {
      const el = this.$refs.list;
      if (el == null) return;
      this.trackHeight = el.clientHeight;
      const overflow = el.scrollHeight > el.clientHeight + 1;
      this.overflow = overflow;
      if (!overflow) {
        this.thumbHeight = 0;
        this.thumbTop = 0;
        return;
      }
      const ratio = el.clientHeight / el.scrollHeight;
      // 419：最短 32px；轨道不足时受轨道边界约束不溢出。
      this.thumbHeight = Math.min(el.clientHeight, Math.max(tokens.results.toastThumbMinPx, ratio * el.clientHeight));
      const maxTop = el.clientHeight - this.thumbHeight;
      const maxScroll = el.scrollHeight - el.clientHeight;
      this.thumbTop = maxScroll <= 0 ? 0 : (el.scrollTop / maxScroll) * maxTop;
    },
    onScroll() {
      // 409：用户滚动提示区 → 暂停全部倒计时（调用方转交计时器）。
      this.$emit('scroll');
      this.measure();
    },
    onHover(artistId, on) {
      this.$emit('hover', artistId, on);
    },
    startDrag(e) {
      // 410：拖动滚动条以释放为结束判据（不附加 300ms）。
      this.dragging = true;
      this.dragStartY = e.clientY;
      this.dragStartTop = this.$refs.list.scrollTop;
      this.$emit('drag-start');
      document.addEventListener('mousemove', this.onDrag);
      document.addEventListener('mouseup', this.endDrag);
    },
    onDrag(e) {
      if (!this.dragging) return;
      const el = this.$refs.list;
      const maxTop = this.trackHeight - this.thumbHeight;
      if (maxTop <= 0) return;
      const delta = ((e.clientY - this.dragStartY) / maxTop) * (el.scrollHeight - el.clientHeight);
      el.scrollTop = this.dragStartTop + delta;
    },
    endDrag() {
      if (!this.dragging) return;
      this.dragging = false;
      document.removeEventListener('mousemove', this.onDrag);
      document.removeEventListener('mouseup', this.endDrag);
      this.$emit('drag-end');
    },
  },
};
</script>

<style scoped>
.nat {
  position: relative;
  margin: var(--dash-gap) 0;
}
.nat__list {
  /* 429：非空时右侧始终预留 14px 透明轨道空间，溢出与否不改变正文宽度。 */
  padding-right: var(--toast-track);
  overflow-y: auto;
  /* 415：到达边界后由浏览器把剩余滚动传递给主成果页（不设 overscroll-behavior: contain）。 */
  transition: max-height var(--dash-motion) ease-out;
  scrollbar-width: none; /* 416：自定义细滚动条，不用系统默认 */
}
.nat__list::-webkit-scrollbar {
  width: 0;
  height: 0;
}
.nat__items {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
/* 416—419：自定义轨道 14px 命中区，滑块可视 5px、悬停 8px，居中于轨道。 */
.nat__track {
  position: absolute;
  top: 0;
  right: 0;
  width: var(--toast-track);
}
.nat__thumb {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: var(--toast-thumb);
  border-radius: 7px;
  background: var(--dash-border);
  transition: width var(--dash-motion) ease-out, background-color var(--dash-motion) ease-out;
}
.nat__thumb:hover {
  width: var(--toast-thumb-hover);
  background: var(--dash-primary);
}
/* 418：滑块本体命中宽 14px（透明扩展，不改变 5/8px 可视宽，也不占正文宽度）。 */
.nat__thumb::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: var(--toast-thumb-hit);
  transform: translateX(-50%);
}
/* 403—405：整区显隐 150ms Ease-out（快进慢收），动画结束完全退出布局。 */
.nat-enter-active,
.nat-leave-active {
  transition: opacity var(--dash-motion) ease-out, max-height var(--dash-motion) ease-out;
  overflow: hidden;
}
.nat-enter,
.nat-leave-to {
  opacity: 0;
  max-height: 0;
}
.nat-enter-to,
.nat-leave {
  opacity: 1;
  max-height: 240px;
}
/* 426/427：单条淡入与补位均 150ms Ease-out；不延长他条计时。 */
.toast-enter-active {
  transition: opacity var(--dash-motion) ease-out;
}
.toast-enter {
  opacity: 0;
}
.toast-move {
  transition: transform var(--dash-motion) ease-out;
}
</style>
