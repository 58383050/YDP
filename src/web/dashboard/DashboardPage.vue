<template>
  <!-- seq 250（PG02/S04_PORT_PAGE_ONLY）：首次进入默认「端口监控」内页；每内页只容纳自己的
       内容，不纵向堆叠其他内页内容（任务页本体随 M4 交付、成果页本体随 M5 交付，本壳只提供页签与容器）。
       seq 269/270/271（PG04/PG05/PG06=A）：四内页正式名称与从左到右顺序、S04 内容区顶部
       紧凑横向页签（页签组件＝DashboardTabs；不进全局顶栏 254 负向）。
       seq 276（PG11=B）：同一应用会话内每次重新打开 S04 都默认选中端口监控（不恢复关闭前页）；
       seq 277（PG12=A）：同次运行关闭再打开保留任务选择/筛选、端口展开、各页滚动位置——
       这些会话态唯一持有者＝shell/store.js，本组件挂载时不重置（只把激活页归位端口监控）。
       seq 274（PG09=A）：四页各自滚动位置记忆（切走保存、切回恢复；不串用）。
       seq 251（PG03）：主题适配——全部视觉走 tokens 变量（cssVars 下发），零字面色值。
       seq 252（负向）：无独立大标题/副说明/「独立预览」徽标块——本组件不渲染任何标题区。
       seq 258（负向）：无手动重试按钮/流程。 -->
  <div class="dp" :style="cssVars" data-testid="dashboard-page">
    <div class="dp__header">
      <DashboardOverview />
      <DashboardTabs :active="tab" :get-scroll-container="getScrollContainer" @select="select" />
    </div>
    <div ref="body" class="dp__body" data-testid="dashboard-body" @scroll.capture="onBodyScroll">
      <!-- 端口监控（默认页；内容＝PortMonitorPage 全部，不堆叠他页）。
           内页标识由组件根自带（port-monitor-page / runtime-page）——组件标签上
           不得再传 data-testid（Vue 2 父 attr 会覆盖根元素同名 attr）。 -->
      <PortMonitorPage v-if="tab === 'ports'" />
      <!-- 运行状态（内容归属 seq 268） -->
      <RuntimePage v-if="tab === 'runtime'" />
      <!-- B04 M4：抓取任务内页本体（278—330）。仅在激活该页签时挂载（窄屏判定需实测可见宽度），
           :route 透传 §5.4 深链 view:'task'+taskId 选中真实任务。成果页本体随 M5 交付，
           此处不为其建壳、无占位假内容（B04 §13 负向清单）。 -->
      <TasksPage v-if="tab === 'tasks'" ref="tasks" :route="route" />
      <!-- B04 M5：抓取成果内页本体（331—455）。仅在激活该页签时挂载；来源/页码/搜索/展开/
           滚动会话态由 shell/store.js 唯一持有（378—382），离页即销毁（411 提示不跨页保留）。 -->
      <ResultsPage v-if="tab === 'results'" ref="results" />
    </div>
  </div>
</template>

<script>
import DashboardOverview from './DashboardOverview.vue';
import DashboardTabs from './DashboardTabs.vue';
import PortMonitorPage from './PortMonitorPage.vue';
import RuntimePage from './RuntimePage.vue';
import TasksPage from './TasksPage.vue';
import ResultsPage from './ResultsPage.vue';
import tokens from '../shell/tokens.json';
import { getPanelUi, setDashboardScroll } from '../shell/store.js';

// 269/270：默认激活页＝端口监控（250/276）。键序即页签序（labels.TABS 唯一名称来源）。
const DEFAULT_TAB = 'ports';

// §5.4：任务深链（view:'task'+taskId，由 openTarget('task', id) 产出）是定向导航，须落到
// 抓取任务内页并选中真实任务；其余形态一律归位端口监控（276 每次重开 S04 默认端口监控）。
function tabForRoute(route) {
  return route && route.view === 'task' ? 'tasks' : DEFAULT_TAB;
}

export default {
  name: 'DashboardPage',
  components: { DashboardOverview, DashboardTabs, PortMonitorPage, RuntimePage, TasksPage, ResultsPage },
  props: {
    route: { type: Object, default: () => ({ page: 'dashboard' }) },
  },
  data() {
    // 276：普通重开归位端口监控；任务深链重开落到抓取任务内页（tabForRoute）。会话态
    // （任务选择/筛选/展开/滚动）由 store.js 唯一持有，本组件挂载时不重置。
    return { tab: tabForRoute(this.route) };
  },
  watch: {
    'ui.runGeneration'() {
      this.tab = DEFAULT_TAB;
      if (this.route.view === 'task') location.replace('#/dashboard');
    },
    // §5.4：dashboard 已挂载时（如同页内 AR 右键 / ROWST 行态 openTarget('task', id) 引发
    // hashchange），仅切换激活页；选中真实任务由 TasksPage 的 route watcher 完成（单一职责）。
    route(r) {
      if (r && r.view === 'task') this.select('tasks');
    },
  },
  computed: {
    ui() {
      return getPanelUi();
    },
    // 251：S04 视觉唯一来源＝tokens（沿用原瀑布流主题变量的既有令牌）；
    // 明暗主题随 Vuetify theme 层切换（dark 布尔是响应式的，切换即重算）。
    cssVars() {
      const palette = this.$vuetify.theme.dark ? tokens.colors.dark : tokens.colors.light;
      return {
        '--dash-border': palette.border,
        '--dash-surface': palette.surface,
        '--dash-primary': palette.primary,
        '--dash-gap': `${tokens.layout.gapPx}px`,
        '--dash-radius': `${tokens.layout.radiusPx}px`,
        '--dash-motion': `${tokens.layout.motionMs}ms`,
        '--dash-body-size': `${tokens.layout.bodyFontSizePx}px`,
        '--dash-control-size': `${tokens.layout.controlFontSizePx}px`,
        '--dash-body-max': `calc(100vh - ${tokens.layout.appBarHeightPx}px - ${tokens.layout.gapPx * 2}px)`,
      };
    },
  },
  created() {
    // 275/280/E10：内页可能有自己的滚动栏（任务页左右两栏各自滚动），页签显隐必须跟随
    // 「当前内页有效滚动容器」。这里给出稳定聚合容器：捕获内页任一滚动，上报**哪个容器**
    // 与该容器当次位置（事件时快照）；方向判定仍只在 scroll-visibility 指令内按容器分别采样，
    // 不在壳里再算一遍方向（同一事实单处表示）。
    const listeners = new Set();
    this.scrollHub = {
      scrollSource: null,
      scrollTop: 0,
      addEventListener: (type, cb) => { if (type === 'scroll') listeners.add(cb); },
      removeEventListener: (type, cb) => { if (type === 'scroll') listeners.delete(cb); },
    };
    this.trackScroll = (target) => {
      this.scrollHub.scrollSource = target;
      this.scrollHub.scrollTop = target.scrollTop;
      for (const cb of listeners) cb();
    };
  },
  mounted() {
    // 277：挂载（重开）不重置 store 的筛选/展开/滚动会话态；只按 route 归位激活页
    // （276 默认端口监控；§5.4 任务深链落抓取任务内页）。
    this.tab = tabForRoute(this.route);
    // 274：重开回到该页时恢复其滚动位置（同会话记忆）。
    this.$nextTick(() => this.restoreScroll(this.tab));
  },
  beforeDestroy() {
    // 切离 S04 前保存当前页滚动位置（274：各页独立记忆，不串用）。
    this.saveScroll(this.tab);
  },
  methods: {
    // 275：页签显隐的滚动容器＝当前内页有效滚动者（内页无自有滚动时即外层 body）。
    getScrollContainer() {
      return this.scrollHub;
    },
    // 280：捕获阶段收内页任意滚动（scroll 不冒泡，但捕获会经过祖先）；记录最后滚动者。
    onBodyScroll(e) {
      this.trackScroll(e.target);
    },
    // 274/277：任务页两栏滚动由任务页自己存取（本壳只转交，不复制其滚动表示）。
    innerPage(key) {
      if (key === 'tasks') return this.$refs.tasks ?? null;
      if (key === 'results') return this.$refs.results ?? null;
      return null;
    },
    select(key) {
      if (key === this.tab) return;
      this.saveScroll(this.tab); // 离开页记住位置
      this.tab = key;
      // 274：切回恢复该页位置（内容高度可能已变——钳制由浏览器自然完成，安全恢复）。
      this.$nextTick(() => this.restoreScroll(key));
    },
    saveScroll(key) {
      const page = this.innerPage(key);
      if (page != null && typeof page.saveScroll === 'function') {
        page.saveScroll();
        return;
      }
      if (this.$refs.body == null) return;
      setDashboardScroll(key, this.$refs.body.scrollTop);
    },
    restoreScroll(key) {
      const page = this.innerPage(key);
      if (page != null && typeof page.restoreScroll === 'function') {
        page.restoreScroll();
        return;
      }
      const body = this.$refs.body;
      if (body == null) return;
      const target = this.ui.dashboardScroll[key] ?? 0;
      body.scrollTop = target;
      if (target === 0) return;
      // 内页数据是异步取数：内容高度到位前赋值会被浏览器钳到 0。内容一变再补一次，
      // 到位即停止；2s 兜底断开，不长期占用观察。
      const observer = new MutationObserver(() => {
        body.scrollTop = target;
        if (body.scrollTop >= target) observer.disconnect();
      });
      observer.observe(body, { childList: true, subtree: true });
      setTimeout(() => observer.disconnect(), 2000);
    },
  },
};
</script>

<style scoped>
.dp,
.dp__header {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.dp__header:has(> .sv-hidden) {
  display: none;
}
.dp {
  padding: var(--dash-gap);
}
/* S04 内页滚动容器（274 滚动记忆 / 275 显隐监听对象）；高度＝视口减顶栏与两倍间距（tokens）。 */
.dp__body {
  max-height: var(--dash-body-max);
  overflow-y: auto;
}
</style>
