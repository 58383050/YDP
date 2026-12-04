<template>
  <!-- 299—312/133：「失败与恢复」组内容。跨来源统一时间线，顶层真实时间倒序（最新在前）；
       已确认恢复的同一故障链合并为一条「恢复」条目（外层按恢复确认时间倒序），内部步骤
       按真实发生时间正序；底层原始证据保留不删除、不去重、不伪造恢复。 -->
  <div class="tft" data-testid="task-failure-timeline">
    <div
      v-for="e in ordered"
      :key="e.id"
      class="tft__item"
      data-testid="task-timeline-item"
      :data-kind="e.kind"
      :data-merged="e.merged ? '1' : '0'"
    >
      <button
        type="button"
        class="tft__head"
        :data-testid="`task-timeline-head-${e.id}`"
        :aria-expanded="openEvent === timelineKey(e) ? 'true' : 'false'"
        @click="toggle(timelineKey(e))"
      >
        <span class="tft__time" data-testid="task-timeline-time">{{ formatTime(e.confirmedAt ?? e.ts) }}</span>
        <span class="tft__kind">{{ kindText(e.kind) }}</span>
        <span v-if="e.source" class="tft__source">{{ sourceText(e.source) }}</span>
        <span class="tft__summary" data-testid="task-timeline-label">{{ summaryText(e) }}</span>
        <span class="tft__arrow" aria-hidden="true">{{ openEvent === timelineKey(e) ? '▾' : '▸' }}</span>
      </button>

      <!-- 312：合并恢复条目未展开摘要同时显示可信首次失败与确认恢复时间。 -->
      <p v-if="e.merged" class="tft__merge" data-testid="task-timeline-merge">
        {{ EVENT_TIME_LABEL }}：{{ formatTime(e.firstFailedAt) }} → {{ formatTime(e.confirmedAt) }}
      </p>

      <!-- 300/301/306：详细证据在该事件下方原位展开；同条再点收起；一次仅一条。 -->
      <div v-if="openEvent === timelineKey(e)" class="tft__body" :data-testid="`task-timeline-body-${e.id}`">
        <!-- 308：合并恢复事件内部过程按真实发生时间正序逐条展示失败、每次…与恢复。 -->
        <div v-if="e.merged" class="tft__steps">
          <p class="tft__steps-title">{{ EVENT_STEP_LABEL }}</p>
          <div v-for="step in e.steps" :key="step.id" class="tft__step" data-testid="task-timeline-step">
            <button
              type="button"
              class="tft__step-head"
              :data-testid="`task-timeline-step-head-${step.id}`"
              :aria-expanded="openStep === step.id ? 'true' : 'false'"
              @click="toggleStep(step.id)"
            >
              <span>{{ formatTime(step.ts) }}</span>
              <span>{{ kindText(step.kind) }}</span>
              <span>{{ step.summary || EVENT_DETAIL_EMPTY }}</span>
              <span class="tft__arrow" aria-hidden="true">{{ openStep === step.id ? '▾' : '▸' }}</span>
            </button>
            <!-- 309/310：单步原始技术细节按需展开，一次最多一个。 -->
            <div v-if="openStep === step.id" class="tft__detail" data-testid="task-timeline-step-detail">
              {{ detailText(step.detail) }}
            </div>
          </div>
        </div>
        <!-- 306：完整失败至恢复原始证据（未合并事件即其自身原始 detail）。 -->
        <div class="tft__detail" data-testid="task-timeline-detail">
          {{ detailText(e.detail) }}
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import {
  orderTimeline, toggleEvent, eventAfterNewEvent, eventAfterTaskSwitch, timelineKey,
} from './task-state.js';
import {
  EVENT_KIND_LABELS, EVENT_DETAIL_EMPTY, EVENT_TIME_LABEL,
  EVENT_STEP_LABEL, SOURCE_LABELS, formatTime, failureLabel,
} from './labels.js';

export default {
  name: 'TaskFailureTimeline',
  props: {
    // task-view.js events：已按 ts 倒序、kind!=='pair' 的原始失败/恢复事件。
    events: { type: Array, default: () => [] },
    taskId: { type: Number, default: null },
  },
  data() {
    return {
      EVENT_KIND_LABELS,
      EVENT_DETAIL_EMPTY,
      EVENT_TIME_LABEL,
      EVENT_STEP_LABEL,
      SOURCE_LABELS,
      formatTime,
      failureLabel,
      timelineKey,
      openEvent: null,
      openStep: null,
    };
  },
  computed: {
    // 299/306—312：倒序＋合并＋组内正序全在 task-state.js 单一实现，组件只消费结果。
    ordered() {
      return orderTimeline(this.events);
    },
  },
  created() {
    // 302/303：首次打开或跨任务切换后，全部事件详情收起（只显真实时间倒序摘要）。
    this.openEvent = eventAfterTaskSwitch();
  },
  watch: {
    taskId() {
      this.openEvent = eventAfterTaskSwitch();
      this.openStep = null;
    },
    // 304/307：同任务新增真实事件保持原手动展开事件，禁止新事件抢占阅读（305：不补滚动）；
    // 展开失败被并入合并条目时按链身份承接，键的产生与迁移判定只在 task-state.js。
    events() {
      this.openEvent = eventAfterNewEvent(this.openEvent, this.ordered);
    },
  },
  methods: {
    toggle(key) {
      // 300/301/307：按唯一权威展开键（链身份或独立事件）单开——点新收旧开新、再点当前收起到零。
      this.openEvent = toggleEvent(this.openEvent, key);
      this.openStep = null;
    },
    toggleStep(id) {
      // 309/310：同一合并恢复事件内多个步骤的技术详情一次最多展开一个。
      this.openStep = this.openStep === id ? null : id;
    },
    kindText(kind) {
      return EVENT_KIND_LABELS[kind] ?? kind;
    },
    sourceText(src) {
      return SOURCE_LABELS[src] ?? src;
    },
    summaryText(e) {
      // 261-09/10：失败条目标签按唯一映射取真实类型（不按 reason 原文混报）；
      // 恢复/合并条目仍显摘要。映射本体在 labels.js，组件不复制第二套文案。
      if (e.kind === 'failure') return this.failureLabel(e.type);
      return e.summary || e.kind;
    },
    detailText(d) {
      if (d == null) return EVENT_DETAIL_EMPTY;
      return typeof d === 'object' ? JSON.stringify(d) : String(d);
    },
  },
};
</script>

<style scoped>
.tft {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.tft__item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: var(--dash-gap);
}
.tft__head,
.tft__step-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--dash-gap);
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
  padding: 0;
  cursor: pointer;
  text-align: left;
  width: 100%;
}
.tft__time {
  font-size: var(--dash-control-size);
  opacity: 0.8;
}
.tft__kind,
.tft__source {
  font-size: var(--dash-control-size);
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 0 6px;
}
.tft__summary {
  flex: 1 1 auto;
  word-break: break-all;
}
.tft__arrow {
  opacity: 0.7;
}
.tft__merge,
.tft__steps-title {
  margin: 0;
  font-size: var(--dash-control-size);
  opacity: 0.8;
}
.tft__body,
.tft__steps {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.tft__step {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-left: var(--dash-gap);
  border-left: 1px solid var(--dash-border);
}
.tft__detail {
  font-size: var(--dash-control-size);
  opacity: 0.85;
  word-break: break-all;
  white-space: pre-wrap;
}
</style>
