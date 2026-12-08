<template>
  <!-- 313—319/201—211/432/433：「最近一轮成果」组内容。先分别展示 YID/PID/DID 来源成果卡
       （宽屏横向并排、零间距相接＋竖线分隔，窄屏纵排），点击按需在全部来源卡下方通栏展开
       完整真实指标；整轮可信汇总（TaskRoundSummary）再置于其下。未知不填 0。 -->
  <div class="tlr" data-testid="task-last-round">
    <div class="tlr__cards" data-testid="task-last-round-cards">
      <button
        v-for="s in mainSources"
        :key="s.key"
        type="button"
        class="tlr__card"
        data-testid="task-last-round-source"
        :data-source="s.key"
        :aria-expanded="expandedKey === s.key ? 'true' : 'false'"
        @click="toggle(s.key)"
      >
        <span class="tlr__card-name">{{ SOURCE_LABELS[s.key] }}</span>
        <span class="tlr__card-id">{{ SOURCE_ID_LABEL[s.key] }}</span>
        <span
          v-for="m in metricKeys"
          :key="m"
          class="tlr__card-metric"
          :data-testid="`task-last-round-metric-${m}`"
        >
          {{ LAST_ROUND_METRICS[m] }} {{ metricText(s[m]) }}
        </span>
        <span class="tlr__card-hint">{{ expandedKey === s.key ? ROUND_DETAIL_CLOSE : ROUND_DETAIL_OPEN }}</span>
      </button>
    </div>

    <!-- 331/332/338：低频来源统一进「其他来源」父组（与成果页同一判定），有真实低频才出现。 -->
    <OtherSourcesGroup
      :items="otherItems"
      :open="otherOpen"
      :expanded="otherExpanded"
      @toggle-open="toggleOther"
      @toggle-item="toggleOtherItem"
    />

    <!-- 315/316：完整真实来源成果在全部来源卡下方通栏展开；一次仅一个，再点同一来源收起。
         详情字段集＝LAST_ROUND_DETAIL_FIELDS（完整来源详情，非摘要重复；字段以该对象为唯一
         出处，行数随之自动变化）；不得将所有来源作品 ID 统称 PID（各卡各自 SOURCE_ID_LABEL）。 -->
    <div v-if="opened" class="tlr__detail" data-testid="task-last-round-detail" :data-source="opened.key">
      <p class="tlr__detail-title">{{ SOURCE_LABELS[opened.key] }} · {{ SOURCE_ID_LABEL[opened.key] }}</p>
      <div v-for="(label, k) in sourceFields(opened)" :key="k" class="tlr__detail-row" data-testid="task-last-round-detail-row">
        <span>{{ label }}</span>
        <span>{{ metricText(opened[k]) }}</span>
      </div>
    </div>

    <!-- 313/321：整轮可信去重汇总置于来源之后。 -->
    <TaskRoundSummary :summary="lastRound.summary || { kpis: [], rows: [] }" />
  </div>
</template>

<script>
import OtherSourcesGroup from './OtherSourcesGroup.vue';
import TaskRoundSummary from './TaskRoundSummary.vue';
import { createOtherSourcesState, createMainSourceOpen } from './other-sources-state.js';
import { toggleLastRoundSource, lastRoundSourceAfterTaskSwitch } from './task-state.js';
import {
  SOURCE_LABELS, SOURCE_ID_LABEL, LAST_ROUND_METRICS, LAST_ROUND_DETAIL_FIELDS, TASK_UNKNOWN,
  ROUND_DETAIL_OPEN, ROUND_DETAIL_CLOSE,
} from './labels.js';
import { sourceDetailFields } from './source-labels.js';

export default {
  name: 'TaskLastRound',
  components: { OtherSourcesGroup, TaskRoundSummary },
  // 338/339：当前展开主来源键存会话态单一权威，切任务 detail=null 重建后读初值。
  mixins: [createOtherSourcesState('lastRound'), createMainSourceOpen('lastRound')],
  props: {
    // task-view.js lastRound：{ sources:[{key,newCount,checked,newPages}], summary }
    lastRound: { type: Object, default: () => ({ sources: [], summary: { kpis: [], rows: [] } }) },
    taskId: { type: Number, default: null },
  },
  data() {
    return {
      SOURCE_LABELS,
      SOURCE_ID_LABEL,
      LAST_ROUND_METRICS,
      LAST_ROUND_DETAIL_FIELDS,
      ROUND_DETAIL_OPEN,
      ROUND_DETAIL_CLOSE,
    };
  },
  created() {
    // 338/339：同进度面——切任务经 detail=null 空窗销毁后，按会话态初值＋task-state.js
    //   统一判定（新任务存在该来源才继承，否则全收起）重建主来源详情；首次打开全收起。
    this.expandedKey = lastRoundSourceAfterTaskSwitch(
      this.expandedKey,
      this.mainSources.map((s) => s.key),
    );
  },
  computed: {
    sources() {
      return this.lastRound.sources ?? [];
    },
    // 332：主/其他由服务端 main 标记唯一给出；主来源才出三张卡，低频进统一父组。
    mainSources() {
      return this.sources.filter((s) => s.main);
    },
    otherItems() {
      return this.sources
        .filter((s) => !s.main)
        .map((s) => ({
          key: s.key,
          label: SOURCE_LABELS[s.key] ?? s.key,
          summary: `${LAST_ROUND_METRICS.newCount} ${this.metricText(s.newCount)}`,
          detail: Object.entries(this.sourceFields(s)).map(([k, label]) => ({
            key: k,
            label,
            text: this.metricText(s[k]),
          })),
        }));
    },
    metricKeys() {
      return Object.keys(LAST_ROUND_METRICS);
    },
    opened() {
      return this.mainSources.find((s) => s.key === this.expandedKey) ?? null;
    },
  },
  watch: {
    // 319：跨真实任务切换继承已展开来源类型（新任务存在才继承），否则全收起。
    taskId() {
      this.expandedKey = lastRoundSourceAfterTaskSwitch(
        this.expandedKey,
        this.mainSources.map((s) => s.key),
      );
      // 338/339：子详情按 G352 收起；父组开合按 G353 继承（不改写）。
      this.applyOtherSourcesSwitch();
    },
  },
  methods: {
    sourceFields(source) {
      return sourceDetailFields(LAST_ROUND_DETAIL_FIELDS, source);
    },
    toggle(key) {
      // 315/317/318：通栏详情单开，点新替换旧，再点当前收起，允许全部收起。
      this.expandedKey = toggleLastRoundSource(this.expandedKey, key);
    },
    // 333/336/337 的 toggleOther / toggleOtherItem 由 other-sources-state.js 统一提供。
    metricText(v) {
      // 201—204/209/211：未知不填 0、不补位、不隐藏。
      return v == null ? TASK_UNKNOWN : String(v);
    },
  },
};
</script>

<style scoped>
.tlr {
  container: last-round / inline-size;
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
/* 314/433：三来源摘要卡零间距相接＋竖线分隔，一次通栏单组详情；宽屏横排。 */
.tlr__cards {
  display: flex;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  overflow: hidden;
}
.tlr__card {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
  padding: var(--dash-gap);
  cursor: pointer;
  text-align: left;
  overflow-wrap: anywhere;
}
.tlr__card + .tlr__card {
  border-left: 1px solid var(--dash-border);
}
.tlr__card-name {
  font-weight: 600;
}
.tlr__card-id,
.tlr__card-metric {
  font-size: var(--dash-control-size);
}
.tlr__card-id {
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 0 6px;
}
.tlr__card-hint {
  margin-top: auto;
  font-size: var(--dash-control-size);
  opacity: 0.72;
}
.tlr__detail {
  display: flex;
  flex-direction: column;
  gap: 2px;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: var(--dash-gap);
}
.tlr__detail-title {
  margin: 0;
  font-weight: 600;
}
.tlr__detail-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--dash-gap);
  font-size: var(--dash-control-size);
}
.tlr__detail-row span:first-child {
  opacity: 0.8;
  min-width: 128px;
}
/* 314：窄屏来源卡自适应纵排；竖线改横线。 */
@container last-round (width < 30em) {
  .tlr__cards {
    flex-direction: column;
  }
  .tlr__card + .tlr__card {
    border-left: 0;
    border-top: 1px solid var(--dash-border);
  }
}
</style>
