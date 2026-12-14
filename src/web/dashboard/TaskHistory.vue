<template>
  <!-- 244/249/326—330/SUP-03：「更早抓取历史」组内容。仅列真实旧轮次、最近在前（服务端
       sortHistoryRounds 按真实开始时间倒序直出）；默认只显摘要，允许多开、各自独立收起；
       展开后按来源分区呈现完整成果、末尾保留可信整轮汇总。 -->
  <div class="th" data-testid="task-history">
    <!-- SUP-03：确证空历史由 TaskDetail 的禁用分组标题承载（不可展开），本组件只渲染真实
         旧轮次；不生成假轮次/空白卡/无数据页码。 -->
    <p v-if="history.incomplete" class="th__none">部分历史记录无法核实</p>
    <template>
      <div
        v-for="r in pageRounds"
        :key="r.roundId"
        class="th__round"
        data-testid="task-history-round"
        :data-round-id="r.roundId"
      >
        <!-- 327：默认只显摘要；点击指定轮次原位展开完整成果（真实轮次才渲染按钮）。 -->
        <button
          type="button"
          class="th__head"
          :data-testid="`task-history-head-${r.roundId}`"
          :aria-expanded="isOpen(r.roundId) ? 'true' : 'false'"
          @click="toggle(r.roundId)"
        >
          <span class="th__round-label">{{ ROUND_ID_LABEL }} #{{ r.roundId }}</span>
          <span class="th__round-time">{{ formatTime(r.startedAt) }}</span>
          <span class="th__round-status">{{ statusText(r.status) }}</span>
          <span class="th__arrow" aria-hidden="true">{{ isOpen(r.roundId) ? '▾' : '▸' }}</span>
        </button>

        <div v-if="isOpen(r.roundId)" class="th__detail" :data-testid="`task-history-detail-${r.roundId}`">
          <!-- 330：每个已展开真实旧轮次内按来源分区呈现完整成果，不限于 Y/P/D。 -->
          <p class="th__detail-title">开始 {{ time(r.startedAt) }} · 结束 {{ time(r.endedAt) }} · 快照 {{ time(r.takenAt) }}</p>
          <p class="th__detail-title">{{ SOURCE_SECTION_LABEL }}</p>
          <div
            v-for="sec in mainSections(r)"
            :key="sec.key"
            class="th__src"
            data-testid="task-history-source"
            :data-source="sec.key"
          >
            <span class="th__src-name">{{ sec.label }}</span>
            <div v-for="row in sec.rows" :key="row.key" class="th__src-row">
              <span>{{ row.label }}</span>
              <span>{{ row.text }}</span>
            </div>
          </div>
          <!-- 331/332/338：低频来源统一进「其他来源」父组（与成果页同一判定），有真实低频才出现。 -->
          <OtherSourcesGroup
            :items="otherItems(r)"
            :open="otherOpenRounds.includes(r.roundId)"
            :expanded="otherExpanded[r.roundId] || []"
            @toggle-open="toggleOther(r.roundId)"
            @toggle-item="(key) => toggleOtherItem(r.roundId, key)"
          />
          <p v-if="snapshotSources(r).length === 0 && !r.taskEvents?.length" class="th__none">{{ EVENT_DETAIL_EMPTY }}</p>
          <div v-for="row in evidenceRows(r.taskEvents)" :key="row.key" class="th__src-row">
            任务记录（来源未知） · {{ row.label }} · {{ row.text }}
          </div>
          <!-- 330：末尾保留可信整轮汇总（无快照时如实显示未知，不编造数值）。 -->
          <div class="th__summary" data-testid="task-history-summary">
            <p class="th__detail-title">{{ ROUND_SUMMARY_TITLE }}</p>
            <div v-for="row in summaryRows(r)" :key="row.key" class="th__src-row">
              <span>{{ row.label }}</span>
              <span>{{ row.text }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>
    <!-- 244/249/D005：每页 20 轮＋页码条＋点页码一次直达；页数 ≤1 不渲染（不产生无数据页码）。
         沿用右侧详情整体滚动，不新建页面、不加内部滚动框。 -->
    <div v-if="pageCount > 1" class="th__pager" data-testid="task-history-pager">
      <button
        v-for="p in pageCount"
        :key="p"
        type="button"
        class="th__page"
        :class="{ 'th__page--on': p === page }"
        :data-testid="`task-history-page-${p}`"
        :aria-current="p === page ? 'page' : 'false'"
        @click="goPage(p)"
      >{{ p }}</button>
    </div>
  </div>
</template>

<script>
import { resultFields, evidenceRows } from './result-fields.js';
import { formatVerifiedAt } from './format.js';
import OtherSourcesGroup from './OtherSourcesGroup.vue';
import { otherDetailsAfterSwitch } from './other-sources-state.js';
import { getTaskUi, setTaskHistoryOtherOpen } from '../shell/store.js';
import {
  toggleHistoryRound, historyAfterTaskSwitch, historyAfterPageChange,
  historyPageCount, historyPageRounds, historyPageAfterTaskSwitch,
} from './task-state.js';
import {
  ROUND_ID_LABEL, SOURCE_LABELS, SOURCE_SECTION_LABEL, ROUND_SUMMARY_TITLE,
  EVENT_DETAIL_EMPTY, TASK_STATUS, TASK_UNKNOWN, LAST_ROUND_METRICS, LAST_ROUND_DETAIL_FIELDS,
  formatTime,
} from './labels.js';

export default {
  name: 'TaskHistory',
  components: { OtherSourcesGroup },
  props: {
    // task-view.js history：{ confirmedEmpty, rounds:[{...}] }（rounds 已按真实开始时间倒序）
    history: { type: Object, default: () => ({ confirmedEmpty: true, rounds: [] }) },
    initial: { type: Object, default: null },
    taskId: { type: Number, default: null },
  },
  data() {
    return {
      ROUND_ID_LABEL,
      SOURCE_SECTION_LABEL,
      ROUND_SUMMARY_TITLE,
      EVENT_DETAIL_EMPTY,
      formatTime,
      openRounds: [],
      otherExpanded: {},
      // 244/249：客户端历史页码，默认第 1 页（服务端已倒序，最新轮在前）。
      page: 1,
    };
  },
  computed: {
    // 339（G353）：内层「其他来源」父组开合是会话态、按轮次持有；组件随任务切换重建后仍保留。
    otherOpenRounds() {
      return getTaskUi().historyOtherOpen;
    },
    // 244/249：页数与本页轮次切片只在 task-state.js 纯函数算一次，组件只消费结果。
    pageCount() {
      return historyPageCount(this.history.rounds);
    },
    pageRounds() {
      return historyPageRounds(this.history.rounds, this.page);
    },
  },
  created() {
    const saved = this.initial;
    if (saved && saved.page <= this.pageCount) {
      this.page = saved.page;
      this.openRounds = saved.openRounds.filter(id => this.pageRounds.some(r => r.roundId === id));
      this.otherExpanded = { ...saved.otherExpanded };
    } else this.openRounds = historyAfterTaskSwitch();
  },
  watch: {
    // 327/330：切画师/任务或切历史页码后全部收起（同一 historyAfterPageChange 口径）。
    // 339：外层轮次收起不改写内层「其他来源」父组设定；该设定存会话态，故此处不清。
    taskId() {
      // D006/D007：切画师/任务重置到第 1 页并收起展开（与 openRounds 同一 watcher 合流）。
      this.page = historyPageAfterTaskSwitch();
      this.openRounds = historyAfterPageChange();
      // 338（G352）：低频来源子详情不继承——走 other-sources-state 的统一判定。
      this.otherExpanded = otherDetailsAfterSwitch(this.otherExpanded);
    },
  },
  methods: {
    evidenceRows,
    time(ts) {
      return formatVerifiedAt(ts) ?? TASK_UNKNOWN;
    },
    position() {
      return { page: this.page, openRounds: this.openRounds, otherExpanded: this.otherExpanded };
    },
    isOpen(roundId) {
      return this.openRounds.includes(roundId);
    },
    toggle(roundId) {
      // 328/329：允许多开；再点同轮只收该轮，其他轮次状态不受影响。
      this.openRounds = toggleHistoryRound(this.openRounds, roundId);
    },
    // 244/249：点页码一次到该页；切页后本页展开轮次按 D007 全部收起（同一 historyAfterPageChange）。
    // 不改载荷、不发请求（SUP-07 零副作用：服务端不新增分页参数）。
    goPage(p) {
      if (this.page === p) return;
      this.page = p;
      this.openRounds = historyAfterPageChange();
    },
    statusText(status) {
      return TASK_STATUS[status] ?? TASK_UNKNOWN;
    },
    valText(v) {
      return v == null ? TASK_UNKNOWN : String(v);
    },
    // 332：服务端已按 source-order 投影并给出 main 标记；主来源区只渲染 main，低频进父组。
    // 只取快照里真实存在的来源，不生成假来源分区（SUP-03 不造假历史）。
    snapshotSources(r) {
      return Array.isArray(r.snapshot?.sources) ? r.snapshot.sources : [];
    },
    mainSections(r) {
      return this.snapshotSources(r)
        .filter((s) => s.main)
        .map((s) => ({
          key: s.key,
          label: SOURCE_LABELS[s.key] ?? s.key,
          rows: resultFields(s.key, s.fields, s.evidence),
        }));
    },
    otherItems(r) {
      return this.snapshotSources(r)
        .filter((s) => !s.main)
        .map((s) => ({
          key: s.key,
          label: SOURCE_LABELS[s.key] ?? s.key,
          summary: `${LAST_ROUND_METRICS.newPages} ${this.valText(s.fields?.newPages)}`,
          detail: resultFields(s.key, s.fields, s.evidence),
        }));
    },
    // 333/339：其他来源父组按轮次各自收起，点标题才展开；与轮次展开同一开合规则（再点只收本轮）。
    toggleOther(roundId) {
      setTaskHistoryOtherOpen(toggleHistoryRound(this.otherOpenRounds, roundId));
    },
    // 336/337：同一轮次内低频来源子详情可同时展开；再点只收自身。
    toggleOtherItem(roundId, key) {
      const list = this.otherExpanded[roundId] ?? [];
      const index = list.indexOf(key);
      if (index >= 0) list.splice(index, 1);
      else list.push(key);
      this.$set(this.otherExpanded, roundId, list);
    },
    summaryRows(r) {
      const fields = { newPages: r.summary?.newPages, completeWorks: r.summary?.workCounts?.completeWorks,
        partialWorks: r.summary?.workCounts?.partialWorks };
      return Object.entries(fields).map(([key, value]) => ({
        key, label: LAST_ROUND_DETAIL_FIELDS[key], text: this.valText(value),
      }));
    },
  },
};
</script>

<style scoped>
.th {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.th__round {
  display: flex;
  flex-direction: column;
  gap: 2px;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: var(--dash-gap);
}
.th__head {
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
}
.th__round-label {
  font-weight: 600;
}
.th__round-time,
.th__round-status {
  font-size: var(--dash-control-size);
  opacity: 0.8;
}
.th__arrow {
  margin-left: auto;
  opacity: 0.7;
}
.th__detail {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.th__detail-title {
  margin: 0;
  font-size: var(--dash-control-size);
  font-weight: 600;
  opacity: 0.8;
}
.th__src,
.th__summary {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-left: var(--dash-gap);
  border-left: 1px solid var(--dash-border);
}
.th__src-name {
  font-size: var(--dash-control-size);
  font-weight: 600;
}
.th__src-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--dash-gap);
  font-size: var(--dash-control-size);
  word-break: break-all;
}
.th__src-row span:first-child {
  opacity: 0.8;
  min-width: 96px;
}
.th__none {
  margin: 0;
  font-size: var(--dash-control-size);
  opacity: 0.72;
}
/* 244/249：页码条复用既有紧凑按钮构件（与成果页 rp__page 同形，不新造视觉体系）。 */
.th__pager {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: var(--dash-gap) 0;
}
.th__page {
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  background: transparent;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 2px 8px;
  cursor: pointer;
}
.th__page--on {
  border-color: var(--dash-primary);
  color: var(--dash-primary);
}
</style>
