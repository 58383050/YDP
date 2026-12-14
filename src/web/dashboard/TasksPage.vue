<template>
  <!-- 278—286/272/281/282：抓取任务内页骨架。宽屏左右双栏各自独立滚动、中间可拖分隔线调宽
       （比例经 clampRatio 自适应钳制、拖动后写 ui_pref 持久化）；窄屏先列表→点任务进详情二级
       视图、可返回列表。所选任务/搜索筛选会话态由 store 唯一持有（切页返回恢复，272）。
       实时刷新复用单一 SSE 事件 crawl-changed（§5.2/P9），只读重取对应 GET，不主动探测。
       618 负向：本页无弹窗。 -->
  <div
    ref="root"
    @scroll.capture="rememberScroll"
    class="tp"
    data-testid="task-page"
    :data-ratio="ratioText"
    :data-narrow="narrow ? '1' : '0'"
    :data-view="narrowView"
  >
    <!-- 宽屏双栏：左列表 / 分隔线 / 右详情（280：两栏各自独立滚动区域）。 -->
    <template v-if="!narrow">
      <div class="tp__pane tp__pane--left" :style="leftStyle" data-testid="task-list-pane">
        <TaskGroups ref="groups" :list="list" :selected-task-id="selectedTaskId" @select="selectTask" />
      </div>
      <div
        class="tp__handle"
        data-testid="task-split-handle"
        role="separator"
        aria-orientation="vertical"
        :aria-label="SPLIT_HANDLE_LABEL"
        :aria-valuenow="Math.round(ratio * 100)"
        @mousedown.prevent="startDrag"
      >
        <span class="tp__grip" aria-hidden="true"></span>
      </div>
      <div class="tp__pane tp__pane--right" data-testid="task-detail-pane">
        <TaskDetail ref="detail" :detail="detail" :unavailable="unavailable" :task-id="selectedTaskId" />
      </div>
    </template>

    <!-- 283：窄屏二级视图——先列表，选中任务后显示完整详情，可返回列表，不上下堆叠/不横向滚动。 -->
    <template v-else>
      <div v-if="narrowView === 'list'" class="tp__pane tp__pane--full" data-testid="task-narrow-list">
        <TaskGroups ref="groups" :list="list" :selected-task-id="selectedTaskId" @select="selectTask" />
      </div>
      <div v-else class="tp__pane tp__pane--full" data-testid="task-narrow-detail">
        <button type="button" class="tp__back" data-testid="task-back" @click="backToList">
          {{ NARROW_BACK }}
        </button>
        <TaskDetail ref="detail" :detail="detail" :unavailable="unavailable" :task-id="selectedTaskId" />
      </div>
    </template>
  </div>
</template>

<script>
import { localReadOptions } from '../shell/local-read.js';
import TaskGroups from './TaskGroups.vue';
import TaskDetail from './TaskDetail.vue';
import { getTaskUi, setTaskSelection, onCrawlChanged, getPanelUi, setDashboardScroll } from '../shell/store.js';
import { DEFAULT_SPLIT_RATIO, clampRatio, isNarrow } from './task-state.js';
import { SPLIT_HANDLE_LABEL, NARROW_BACK } from './labels.js';

export default {
  name: 'TasksPage',
  components: { TaskGroups, TaskDetail },
  props: {
    // §5.4 深链 view:'task'+taskId 由 App.vue → DashboardPage 透传（真实任务 ID）。
    route: { type: Object, default: () => ({}) },
  },
  data() {
    return {
      SPLIT_HANDLE_LABEL,
      NARROW_BACK,
      list: { tasks: [], allTasks: [], now: 0, windowMs: 0 },
      detail: null,
      unavailable: false,
      ratio: DEFAULT_SPLIT_RATIO,
      narrow: false,
      narrowView: 'list',
      dragging: false,
      offCrawl: null,
      // 详情请求身份（E01/278）：单调递增序号，每次请求各取一个——任务 ID 只作身份比对，
      // 同一任务再次请求（1→2→1）也各有独立序号，最旧响应后到不得覆盖最新详情。
      detailSeq: 0,
      // 274/277：本页两栏滚动位置的待恢复分量（应用一侧即清一侧，与另一侧是否到达无关）。
      restorePending: null,
      offsets: new WeakMap(),
    };
  },
  computed: {
    // 唯一会话态持有者＝store（272：切页/重开保留所选任务、搜索、筛选；不在本组件重复表示）。
    taskUi() {
      return getTaskUi();
    },
    selectedTaskId() {
      return this.taskUi.selectedTaskId;
    },
    leftStyle() {
      return { width: `${(this.ratio * 100).toFixed(4)}%` };
    },
    ratioText() {
      return this.ratio.toFixed(4);
    },
  },
  watch: {
    // hash 深链变化（如 ROWST 行内 openTarget('task', id)）落到真实任务详情。
    route(r) {
      if (r && r.view === 'task' && r.taskId != null) this.selectTask(r.taskId);
    },
  },
  mounted() {
    window.addEventListener('resize', this.measure);
    window.addEventListener('mousemove', this.onDrag);
    window.addEventListener('mouseup', this.endDrag);
    this.measure();
    // 初次进入：深链优先；否则恢复会话内所选任务（272）。
    const id = this.route.view === 'task' && this.route.taskId != null
      ? this.route.taskId
      : this.taskUi.selectedTaskId;
    if (id != null) this.selectTask(id);
    this.loadList();
    this.loadRatio();
    // §5.2 / §11 P9：抓取侧唯一事件类 crawl-changed → 被动重取，不建第二套轮询/推送。
    this.offCrawl = onCrawlChanged(() => this.loadIfVisible());
    document.addEventListener('visibilitychange', this.onVisibility);
  },
  beforeDestroy() {
    if (this.offCrawl != null) this.offCrawl();
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('resize', this.measure);
    window.removeEventListener('mousemove', this.onDrag);
    window.removeEventListener('mouseup', this.endDrag);
  },
  methods: {
    // 283/284：阈值按「两栏能否保持可读」自适应（isNarrow），不写死视口断点。
    measure() {
      const w = this.$refs.root?.clientWidth ?? 0;
      this.narrow = isNarrow(w);
    },
    selectTask(id) {
      // 272/278：改选后不得继续显示旧任务详情（旧数据不冒充当前选择）。
      if (this.detail != null && this.detail.task.id !== id) this.detail = null;
      this.unavailable = false;
      setTaskSelection(id);
      if (this.narrow) this.narrowView = 'detail';
      this.loadDetail(id);
    },
    backToList() {
      this.narrowView = 'list';
    },
    // 279/284/285：拖动按容器实测宽度换算占比，经 clampRatio 钳到可读上下界（不写死像素）。
    startDrag() {
      this.dragging = true;
    },
    onDrag(e) {
      if (!this.dragging) return;
      const rect = this.$refs.root?.getBoundingClientRect();
      if (rect == null || rect.width === 0) return;
      this.ratio = clampRatio((e.clientX - rect.left) / rect.width);
    },
    endDrag() {
      if (!this.dragging) return;
      this.dragging = false;
      this.persistRatio();
    },
    loadList() {
      return fetch('/api/dashboard/tasks', localReadOptions())
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => {
          this.list = data;
          this.$nextTick(() => this.settleScroll());
        })
        .catch(() => {}); // 读取失败如实保留旧值，本页无重试按钮（258 负向）
    },
    loadDetail(id) {
      // E01（272/278/288）：请求身份＝单调递增序号——先发的旧请求后返回时丢弃，不覆盖后来的选择；
      // 同一任务被重新选中也拿到新序号，旧响应（含 404/失败）同样不得改写当前详情。
      this.detailSeq += 1;
      const seq = this.detailSeq;
      const current = () => this.detailSeq === seq;
      return fetch(`/api/dashboard/tasks/${id}`, localReadOptions())
        .then((res) => {
          if (!current()) return null;
          if (res.status === 404) {
            this.detail = null;
            this.unavailable = true;
            this.$nextTick(() => this.settleScroll());
            return null;
          }
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => {
          if (data == null || !current()) return;
          this.detail = data;
          this.unavailable = false;
          // 277：详情渲染后应用一次待恢复的两栏滚动位置。
          this.$nextTick(() => this.settleScroll());
        })
        .catch(() => {
          if (!current()) return;
          // 读取失败如实提示不可用；不保留旧任务详情冒充当前选择。
          this.detail = null;
          this.unavailable = true;
          this.$nextTick(() => this.settleScroll());
        });
    },
    // 274/277：任务页两栏各自独立滚动——左列表与右详情分别存取（唯一会话态仍在 store）。
    // Vue 销毁整个仪表盘时节点可能已经离开文档，届时读取 scrollTop 会得到 0。
    rememberScroll({ target }) {
      this.offsets.set(target, target.scrollTop);
    },
    offsetOf(el) {
      if (!el) return 0;
      return el.isConnected ? el.scrollTop : this.offsets.get(el) ?? 0;
    },
    saveScroll() {
      const left = this.$refs.groups?.getScrollContainer();
      const right = this.$refs.detail?.getScrollContainer();
      setDashboardScroll('tasks', {
        left: this.offsetOf(left),
        right: this.offsetOf(right),
        taskId: this.selectedTaskId,
        history: this.$refs.detail?.historyPosition(),
      });
    },
    restoreScroll() {
      const state = getPanelUi().dashboardScroll.tasks;
      if (state == null || typeof state !== 'object') return;
      // 复制成分量待恢复（不持有 store 对象本体，避免应用过程中改写会话态）。
      this.restorePending = { left: state.left ?? 0, right: state.taskId === this.selectedTaskId ? state.right : 0 };
      this.$nextTick(() => this.settleScroll());
    },
    // 274/277/E09：两栏各自独立恢复——左栏一渲染出列表行就应用并结束左栏待恢复；
    // 右栏只在自身渲染完成时应用并结束，无选中任务/详情不可用（404）时清右栏待恢复并置 0。
    // 一侧结束不等待另一侧，避免「未选任务」或详情失败时永久停在待恢复、被后续刷新反复拉回。
    applyOffset(el, value) {
      if (!el) return;
      el.scrollTop = value;
      this.offsets.set(el, el.scrollTop);
    },
    settleScroll() {
      const pending = this.restorePending;
      if (pending == null) return;
      // E09：左栏判据＝当前实际渲染的列表（子组件渲染用的同一 computed，不另建「哪个列表在用」）。
      // 默认集合可为空而筛「全部」时列表有行——按默认集合判断会永久挂起，后续刷新再把位置拉回。
      const rendered = this.$refs.groups?.visibleTasks?.length ?? 0;
      if (pending.left != null && rendered > 0) {
        const left = this.$refs.groups?.getScrollContainer();
        this.applyOffset(left, pending.left);
        pending.left = null;
      }
      if (pending.right != null) {
        const right = this.$refs.detail?.getScrollContainer();
        if (this.detail != null) {
          this.applyOffset(right, pending.right);
          pending.right = null;
        } else if (this.selectedTaskId == null || this.unavailable) {
          this.applyOffset(right, 0);
          pending.right = null;
        }
      }
      if (pending.left == null && pending.right == null) this.restorePending = null;
    },
    // 282：分栏比例唯一持久化＝ui_pref（014），页码不入表；无记录时 clampRatio 取默认。
    loadRatio() {
      return fetch('/api/ui-prefs/task_split_ratio', localReadOptions())
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => { this.ratio = clampRatio(data.value); })
        .catch(() => {});
    },
    persistRatio() {
      return fetch('/api/ui-prefs/task_split_ratio', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ value: this.ratio }),
      }).catch(() => {});
    },
    onVisibility() {
      if (document.visibilityState === 'visible') this.refreshAll();
    },
    loadIfVisible() {
      if (document.visibilityState === 'visible') this.refreshAll();
    },
    refreshAll() {
      this.loadList();
      const id = this.taskUi.selectedTaskId;
      if (id != null) this.loadDetail(id);
    },
  },
};
</script>

<style scoped>
.tp {
  display: flex;
  align-items: stretch;
  /* 285：两栏独立滚动区域尽量占满 S04 可用高度，减少空白。 */
  height: calc(var(--dash-body-max) - 40px);
  min-width: 0;
}
.tp__pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.tp__pane--left {
  flex: 0 0 auto;
}
.tp__pane--right {
  flex: 1 1 0;
}
.tp__pane--full {
  flex: 1 1 auto;
}
.tp__handle {
  flex: 0 0 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: col-resize;
  background: transparent;
  border-left: 1px solid var(--dash-border);
  border-right: 1px solid var(--dash-border);
}
.tp__grip {
  width: 2px;
  height: 32px;
  background: var(--dash-border);
  border-radius: var(--dash-radius);
}
.tp__back {
  align-self: flex-start;
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  padding: 2px 10px;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  background: transparent;
  cursor: pointer;
  margin-bottom: var(--dash-gap);
}
</style>
