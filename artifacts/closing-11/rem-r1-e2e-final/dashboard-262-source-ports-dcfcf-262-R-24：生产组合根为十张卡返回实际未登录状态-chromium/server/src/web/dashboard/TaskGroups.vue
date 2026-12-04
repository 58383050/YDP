<template>
  <!-- 278/131/260/132/286：任务内页左栏——任务分组/列表、默认四类＋滚动 24h 最近完成、
       任务行基础信息、全量可查；搜索/状态筛选随下滑隐藏上滑重现（复用 M3 单一指令）。
       分栏比例/窄屏骨架由 TasksPage 持有，本组件只负责左栏这一块内容（职责分层）。 -->
  <div class="tg" data-testid="task-groups">
    <!-- 286（PG21）：左栏搜索与状态筛选显隐；载荷＝返回滚动容器的取值函数，
         显隐载体＝shell/scroll-visibility.js（M3 页签同一实现，M4 不建第二套）。 -->
    <div
      v-scroll-visibility="getScrollContainer"
      class="tg__bar"
      data-testid="task-search-bar"
    >
      <input
        type="search"
        class="tg__input"
        data-testid="task-search"
        :placeholder="TASK_SEARCH_PLACEHOLDER"
        :value="taskUi.search"
        @input="onSearch"
      />
      <label class="tg__filter">
        <span class="tg__filter-label">{{ TASK_FILTER_LABEL }}</span>
        <select class="tg__select" data-testid="task-filter" :value="taskUi.statusFilter" @change="onFilter">
          <option v-for="opt in filterOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
        </select>
      </label>
    </div>

    <!-- 独立滚动容器（280：左栏独立滚动；也是 286 显隐指令监听的滚动容器）。 -->
    <div ref="list" class="tg__list" data-testid="task-list-scroll">
      <p v-if="visibleTasks.length === 0" class="tg__empty" data-testid="task-list-empty">
        {{ TASK_LIST_EMPTY }}
      </p>
      <button
        v-for="t in visibleTasks"
        :key="t.id"
        type="button"
        class="tg__row"
        :class="{ 'tg__row--on': t.id === selectedTaskId }"
        data-testid="task-row"
        :data-task-id="t.id"
        :data-status="t.status"
        :data-recent="t.recentCompleted ? '1' : '0'"
        @click="$emit('select', t.id)"
      >
        <span class="tg__row-main">
          <span class="tg__row-name" data-testid="task-row-name">{{ t.artistName || TASK_UNKNOWN }}</span>
          <span class="tg__row-status" data-testid="task-row-status">{{ statusText(t.status) }}</span>
          <span v-if="t.recentCompleted" class="tg__row-recent" data-testid="task-row-recent">{{ TASK_RECENT }}</span>
        </span>
        <span class="tg__row-sub">
          <!-- 132：卡片数取真实在册登记行；已完成页数无可靠事实源→如实未知，不填 0 -->
          <span data-testid="task-row-cards">{{ TASK_CARDS }} {{ t.cardCount }}</span>
          <span data-testid="task-row-pages">{{ TASK_PAGES }} {{ pagesText(t.pagesCompleted) }}</span>
        </span>
      </button>
      <!-- 208/216：抓取与下载工作流彻底分离，任务成果面不含原图下载结果。 -->
      <p class="tg__note" data-testid="task-crawl-note">{{ CRAWL_DOWNLOAD_NOTE }}</p>
    </div>
  </div>
</template>

<script>
import { scrollVisibility } from '../shell/scroll-visibility.js';
import {
  getTaskUi, setTaskSearch, setTaskStatusFilter,
} from '../shell/store.js';
import { filterTasks } from './task-state.js';
import {
  TASK_SEARCH_PLACEHOLDER, TASK_FILTER_DEFAULT, TASK_FILTER_ALL, TASK_FILTER_LABEL,
  TASK_LIST_EMPTY, TASK_STATUS, TASK_RECENT, TASK_UNKNOWN, TASK_NOT_PROVIDED,
  TASK_PAGES, TASK_CARDS, CRAWL_DOWNLOAD_NOTE,
} from './labels.js';

export default {
  name: 'TaskGroups',
  directives: { scrollVisibility },
  props: {
    // 服务端只读投影 /api/dashboard/tasks：{ tasks（默认集合）, allTasks（全量）, now, windowMs }
    list: { type: Object, default: () => ({ tasks: [], allTasks: [], now: 0, windowMs: 0 }) },
    selectedTaskId: { type: Number, default: null },
  },
  data() {
    return {
      TASK_SEARCH_PLACEHOLDER,
      TASK_FILTER_LABEL,
      TASK_LIST_EMPTY,
      TASK_RECENT,
      TASK_UNKNOWN,
      TASK_PAGES,
      TASK_CARDS,
      CRAWL_DOWNLOAD_NOTE,
    };
  },
  computed: {
    // 唯一状态持有者＝shell/store.js（272 跨页返回恢复搜索筛选；比例不在此重复表示）。
    taskUi() {
      return getTaskUi();
    },
    filterOptions() {
      return [
        { value: 'default', label: TASK_FILTER_DEFAULT },
        { value: 'all', label: TASK_FILTER_ALL },
        ...Object.keys(TASK_STATUS).map((k) => ({ value: k, label: TASK_STATUS[k] })),
      ];
    },
    // 131(2)/260：'default' 用服务端默认集合；'all' 或具体状态走全量，不因默认筛选被删除。
    visibleTasks() {
      return filterTasks({
        defaultTasks: this.list.tasks ?? [],
        allTasks: this.list.allTasks ?? [],
        statusFilter: this.taskUi.statusFilter,
        search: this.taskUi.search,
      });
    },
  },
  methods: {
    getScrollContainer() {
      return this.$refs.list ?? null;
    },
    onSearch(e) {
      setTaskSearch(e.target.value);
    },
    onFilter(e) {
      setTaskStatusFilter(e.target.value);
    },
    statusText(status) {
      return TASK_STATUS[status] ?? TASK_UNKNOWN;
    },
    pagesText(value) {
      return value == null ? TASK_NOT_PROVIDED : String(value);
    },
  },
};
</script>

<style scoped>
.tg {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
  min-width: 0;
  height: 100%;
}
/* 286：下滑隐藏、上滑重现；透明度保持布局稳定（与 M3 页签同一 sv-hidden 类）。 */
.tg__bar {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
  transition: opacity var(--dash-motion) ease-out;
}
.tg__bar.sv-hidden {
  opacity: 0;
  pointer-events: none;
}
.tg__input,
.tg__select {
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  background: var(--dash-surface);
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 4px 6px;
  box-sizing: border-box;
  width: 100%;
}
.tg__filter {
  display: flex;
  align-items: center;
  gap: var(--dash-gap);
}
.tg__filter-label {
  font-size: var(--dash-control-size);
  opacity: 0.8;
  white-space: nowrap;
}
.tg__list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.tg__row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font: inherit;
  color: inherit;
  text-align: left;
  background: transparent;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: var(--dash-gap);
  cursor: pointer;
}
.tg__row--on {
  border-color: var(--dash-primary);
}
.tg__row-main,
.tg__row-sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--dash-gap);
}
.tg__row-name {
  font-weight: 600;
  margin-right: auto;
}
.tg__row-status,
.tg__row-recent {
  font-size: var(--dash-control-size);
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 0 6px;
}
.tg__row-sub {
  font-size: var(--dash-control-size);
  opacity: 0.8;
}
.tg__empty,
.tg__note {
  margin: 0;
  font-size: var(--dash-control-size);
  opacity: 0.72;
}
</style>
