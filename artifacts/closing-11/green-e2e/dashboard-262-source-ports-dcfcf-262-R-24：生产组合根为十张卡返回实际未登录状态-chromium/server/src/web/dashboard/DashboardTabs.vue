<template>
  <!-- seq 271（PG06=A）：S04 内容区顶部紧凑横向页签；不是全局快捷入口、不进顶栏（254 负向）。
       seq 269/270：名称与从左到右顺序唯一来源＝labels.TABS（端口监控→抓取任务→抓取成果→运行状态）。
       seq 275（PG10 用户自定义）：页签随下方内页内容滚动方向显隐——下滑隐藏、上滑立即重现、
       页顶正常可见；显隐载体＝shell/scroll-visibility.js 单一实现（M4 任务页左栏复用同一指令）。
       显隐只改可见性，不触发业务切页/滚动重置（275(3)）。 -->
  <div
    v-scroll-visibility="getScrollContainer"
    class="dash-tabs"
    data-testid="dashboard-tabs"
    role="tablist"
  >
    <button
      v-for="tab in tabs"
      :key="tab.key"
      type="button"
      class="dash-tabs__tab"
      :class="{ 'dash-tabs__tab--active': tab.key === active }"
      :data-testid="`dashboard-tab-${tab.key}`"
      role="tab"
      :aria-selected="tab.key === active"
      @click="select(tab.key)"
    >
      {{ tab.label }}
    </button>
  </div>
</template>

<script>
import { scrollVisibility } from '../shell/scroll-visibility.js';
import { TABS } from './labels.js';

export default {
  name: 'DashboardTabs',
  directives: { scrollVisibility },
  props: {
    // 当前选中内页（唯一状态持有者＝shell/store.js，跨重开按 276 每次回默认页）。
    active: { type: String, required: true },
    // 滚动容器取值函数（275：监听 S04 内页内容的滚动方向；容器由 DashboardPage 提供）。
    getScrollContainer: { type: Function, required: true },
  },
  computed: {
    tabs() {
      return TABS;
    },
  },
  methods: {
    select(key) {
      this.$emit('select', key);
    },
  },
};
</script>

<style scoped>
/* 紧凑横向页签：沿 tokens 既有构件（间距 gapPx、圆角 radiusPx、控制字号），不另造视觉体系。 */
.dash-tabs {
  display: flex;
  flex-direction: row;
  gap: var(--dash-gap);
  padding-bottom: var(--dash-gap);
  transition: opacity var(--dash-motion) ease-out;
}
/* seq 275：下滑隐藏（用透明度保持布局稳定，避免占位收起引发内容高度跳动；
   页签隐藏期间不可交互由 pointer-events 保证；显隐不改变页内滚动位置）。 */
.dash-tabs.sv-hidden {
  opacity: 0;
  pointer-events: none;
}
.dash-tabs__tab {
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  padding: 2px 10px;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  background: transparent;
  cursor: pointer;
}
.dash-tabs__tab--active {
  border-color: var(--dash-primary);
  color: var(--dash-primary);
}
</style>
