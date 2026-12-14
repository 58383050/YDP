<template>
  <!-- 278/131/287—289/244/249/261/264：右栏详情宿主。左选右详（真实任务 ID／轮次）、
       右侧从上到下排列的可展开内容分组（不是右栏子页签）；单组展开、新组开旧组关、
       再点当前收起，跨任务继承组别；当前展开组的标题随右栏下滑隐藏、上滑立即重现。
       四个组正文各自交给对应组件，本组件只做容器与接线。 -->
  <div class="td" data-testid="task-detail">
    <!-- 278/131：任务身份定位＝真实任务 ID／轮次／状态（不可用或空选如实提示，不伪造详情）。 -->
    <div v-if="detail" class="td__id" data-testid="task-detail-identity">
      <span data-testid="task-detail-id">{{ TASK_ID_LABEL }} #{{ detail.task.id }}</span>
      <span data-testid="task-detail-artist">{{ detail.task.artistName || TASK_UNKNOWN }}</span>
      <span data-testid="task-detail-status">{{ statusText }}</span>
      <span v-if="detail.round" data-testid="task-detail-round">{{ ROUND_ID_LABEL }} #{{ detail.round.id }}</span>
      <span v-else data-testid="task-detail-round">{{ ROUND_ID_LABEL }} {{ TASK_UNKNOWN }}</span>
    </div>

    <div ref="body" class="td__scroll" data-testid="task-detail-scroll">
      <template v-if="detail">
        <!-- 287（PG22=A）：纵向分组——每组标题紧接其正文，依次自上而下排列。 -->
        <section
          v-for="g in MAIN_GROUPS"
          :key="g"
          class="td__group"
          :data-testid="`task-group-${g}`"
        >
          <!-- 287：当前选中/展开组的标题入口随右栏滚动显隐；折叠组的常规入口始终可访问。
               SUP-03（E04）：确证空历史时该组标题本身禁用/低强调并标「暂无记录」，不可展开。 -->
          <button
            v-scroll-visibility="titleScrollGetter(g)"
            type="button"
            class="td__group-head"
            :class="{
              'td__group-head--on': openGroup === g,
              'td__group-head--disabled': isDisabled(g),
            }"
            :data-testid="`task-group-head-${g}`"
            :aria-expanded="openGroup === g ? 'true' : 'false'"
            :aria-disabled="isDisabled(g) ? 'true' : 'false'"
            :disabled="isDisabled(g)"
            @click="toggleGroup(g)"
          >
            {{ groupTitle(g) }}
          </button>

          <!-- 287—289：仅同时一组有正文；再点当前组收起（允许全收起）。 -->
          <div v-if="openGroup === g" class="td__body" :data-testid="`task-group-body-${g}`">
            <TaskSourceProgress
              v-if="g === 'progress'"
              :sources="detail.sourceProgress"
              :task-id="detail.task.id"
              :get-scroll-container="getScrollContainer"
            />
            <TaskFailureTimeline
              v-else-if="g === 'failure'"
              :events="detail.events"
              :task-id="detail.task.id"
            />
            <TaskLastRound
              v-else-if="g === 'lastRound'"
              :last-round="detail.lastRound"
              :task-id="detail.task.id"
            />
            <TaskHistory
              v-else-if="g === 'history'"
              ref="history"
              :initial="historyStart"
              :history="detail.history"
              :task-id="detail.task.id"
            />
          </div>
        </section>

        <!-- 261/264：通俗短标签与简短必要说明（给既有词表真实生产读者），不误导、不展开技术细节。 -->
        <div class="td__notes" data-testid="task-detail-notes">
          <span class="td__notes-title">{{ TASK_TERM_LEGEND }}</span>
          <span>{{ termText }}</span>
          <span class="td__notes-title">{{ TASK_SHORT_NOTE_LEGEND }}</span>
          <span>{{ shortNoteText }}</span>
          <span>{{ TECH_TERM_NOTE }}</span>
        </div>
      </template>

      <p v-else-if="unavailable" class="td__hint" data-testid="task-detail-unavailable">
        {{ TASK_DETAIL_UNAVAILABLE }}
      </p>
      <p v-else class="td__hint" data-testid="task-pick-hint">{{ TASK_PICK_HINT }}</p>
    </div>
  </div>
</template>

<script>
import { scrollVisibility } from '../shell/scroll-visibility.js';
import TaskSourceProgress from './TaskSourceProgress.vue';
import TaskFailureTimeline from './TaskFailureTimeline.vue';
import TaskLastRound from './TaskLastRound.vue';
import TaskHistory from './TaskHistory.vue';
import { MAIN_GROUPS, toggleMainGroup, mainGroupAfterTaskSwitch } from './task-state.js';
import { getPanelUi, getTaskUi, setTaskOpenGroup } from '../shell/store.js';
import {
  MAIN_GROUP_TITLES, TASK_PICK_HINT, TASK_DETAIL_UNAVAILABLE, TASK_STATUS, TASK_UNKNOWN,
  TASK_ID_LABEL, ROUND_ID_LABEL, TASK_TERMS, TASK_SHORT_NOTE, TECH_TERM_NOTE,
  TASK_TERM_LEGEND, TASK_SHORT_NOTE_LEGEND, HISTORY_TITLE_WITH_EMPTY,
} from './labels.js';

export default {
  name: 'TaskDetail',
  components: { TaskSourceProgress, TaskFailureTimeline, TaskLastRound, TaskHistory },
  directives: { scrollVisibility },
  props: {
    // task-view.js GET /api/dashboard/tasks/:id 详情投影；null＝未选中。
    detail: { type: Object, default: null },
    // 272：任务确已不可用（404）→ 如实提示，不伪造成功。
    unavailable: { type: Boolean, default: false },
    taskId: { type: Number, default: null },
  },
  data() {
    const saved = getPanelUi().dashboardScroll.tasks;
    return {
      historyStart: saved?.taskId === this.taskId ? saved.history : null,
      MAIN_GROUPS,
      MAIN_GROUP_TITLES,
      TASK_PICK_HINT,
      TASK_DETAIL_UNAVAILABLE,
      TASK_ID_LABEL,
      ROUND_ID_LABEL,
      TASK_UNKNOWN,
      TECH_TERM_NOTE,
      TASK_TERM_LEGEND,
      TASK_SHORT_NOTE_LEGEND,
    };
  },
  computed: {
    openGroup: {
      get() { return getTaskUi().openGroup; },
      set: setTaskOpenGroup,
    },
    statusText() {
      return this.detail == null ? '' : (TASK_STATUS[this.detail.task.status] ?? TASK_UNKNOWN);
    },
    termText() {
      return Object.values(TASK_TERMS).join(' · ');
    },
    shortNoteText() {
      return Object.values(TASK_SHORT_NOTE).join(' · ');
    },
    // SUP-03：确证空历史＝该分组不可展开（标题禁用并标「暂无记录」）。
    historyEmpty() {
      return this.detail?.history?.confirmedEmpty === true;
    },
  },
  watch: {
    // 288：左侧改选不同画师/任务时，右侧继续打开刚才查看的同类详情分组（数据换为新任务）。
    taskId() {
      this.historyStart = null;
      this.openGroup = mainGroupAfterTaskSwitch(this.openGroup);
    },
    // 历史变为确证空（例如数据更新）时，已展开的空历史组按 SUP-03 收起。
    historyEmpty: {
      immediate: true,
      handler(empty) {
        if (empty && this.openGroup === 'history') this.openGroup = null;
      },
    },
  },
  methods: {
    historyPosition() {
      return this.$refs.history?.[0]?.position();
    },
    getScrollContainer() {
      return this.$refs.body ?? null;
    },
    // 287：只有当前展开组的标题绑定右栏滚动容器；其余常规入口不参与显隐。
    titleScrollGetter(group) {
      return () => (this.openGroup === group ? this.getScrollContainer() : null);
    },
    isDisabled(group) {
      return group === 'history' && this.historyEmpty;
    },
    groupTitle(group) {
      return this.isDisabled(group)
        ? HISTORY_TITLE_WITH_EMPTY(MAIN_GROUP_TITLES[group])
        : MAIN_GROUP_TITLES[group];
    },
    toggleGroup(g) {
      if (this.isDisabled(g)) return; // SUP-03：鼠标/键盘都不得展开确证空历史
      // 287：单开、新开旧关、再点当前收起（全部收起允许）。
      this.historyStart = null;
      this.openGroup = toggleMainGroup(this.openGroup, g);
    },
  },
};
</script>

<style scoped>
.td {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
  min-width: 0;
  height: 100%;
}
.td__id {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--dash-gap);
  font-size: var(--dash-control-size);
  border-bottom: 1px solid var(--dash-border);
  padding-bottom: var(--dash-gap);
}
.td__id [data-testid="task-detail-id"] {
  font-weight: 600;
}
.td__scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
/* 287：纵向分组容器（标题在上、正文紧接其下）。 */
.td__group {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.td__group-head {
  font: inherit;
  font-size: var(--dash-control-size);
  font-weight: 600;
  color: inherit;
  text-align: left;
  padding: 2px 10px;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  background: transparent;
  cursor: pointer;
  transition: opacity var(--dash-motion) ease-out;
}
.td__group-head--on {
  border-color: var(--dash-primary);
  color: var(--dash-primary);
}
/* SUP-03：确证空历史＝禁用/低强调视觉（不可展开）。 */
.td__group-head--disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
/* 287：当前展开组标题下滑隐藏（透明保持布局，不改变正文高度与滚动位置）。 */
.td__group-head.sv-hidden {
  opacity: 0;
  pointer-events: none;
}
.td__body {
  display: flex;
  flex-direction: column;
}
.td__notes {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: var(--dash-control-size);
  opacity: 0.8;
  word-break: break-all;
}
.td__notes-title {
  font-weight: 600;
}
.td__hint {
  margin: 0;
  font-size: var(--dash-control-size);
  opacity: 0.72;
}
</style>
