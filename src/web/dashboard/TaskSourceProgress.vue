<template>
  <!-- 135—142/262/290—298：「当前任务及来源进度」组内容。Y/P/D 各自独立、纵排；
       无可靠事实的字段一律显示未知，不以 0／估算／游标差填充；次级来源单开、异常优先 Y>P>D。 -->
  <div class="tsp" data-testid="task-source-progress">
    <div
      v-for="s in mainSources"
      :key="s.key"
      class="tsp__src"
      data-testid="task-source-block"
      :data-source="s.key"
    >
      <!-- 290（E06）：当前来源标题入口随右栏滚动方向显隐（与主组标题、左栏筛选各自独立）。 -->
      <button
        v-scroll-visibility="headScrollGetter(s.key)"
        type="button"
        class="tsp__head"
        :data-testid="`task-source-head-${s.key}`"
        :aria-expanded="expandedKey === s.key ? 'true' : 'false'"
        @click="toggle(s.key)"
      >
        <span class="tsp__name">{{ SOURCE_LABELS[s.key] }}</span>
        <span class="tsp__id">{{ SOURCE_ID_LABEL[s.key] }}</span>
        <span v-if="s.hasAnomaly" class="tsp__anomaly" data-testid="task-source-anomaly">{{ SOURCE_ANOMALY }}</span>
        <span class="tsp__arrow" aria-hidden="true">{{ expandedKey === s.key ? '▾' : '▸' }}</span>
      </button>

      <!-- 262：展开后直显各来源进度、已处理位置与缓冲/待处理数量；字段全集由单一词表决定。 -->
      <div v-if="expandedKey === s.key" class="tsp__body" :data-testid="`task-source-body-${s.key}`">
        <div v-for="(label, k) in sourceFields(s)" :key="k" class="tsp__field" data-testid="task-source-field">
          <span class="tsp__field-label">{{ label }}</span>
          <span class="tsp__field-value" :data-testid="`task-source-value-${k}`">{{ display(s, k) }}</span>
        </div>
        <div v-for="page in s.pidPages" :key="'pid-' + page.pid" class="tsp__field" data-testid="task-pid-pages">
          <span class="tsp__field-label">PID {{ page.pid }}</span>
          <span class="tsp__field-value">{{ sourceFieldText('pageInfo', page) }}</span>
        </div>
        <!-- 141：逐 UID 访问状态只列真实项；无真实项如实显示未知，不编造 UID 行。 -->
        <div class="tsp__field" data-testid="task-source-uid">
          <span class="tsp__field-label">{{ SOURCE_UID_STATES }}</span>
          <span class="tsp__field-value" data-testid="task-source-value-uidStates">{{ uidStateText(s.uidStates) }}</span>
        </div>
      </div>
    </div>
    <!-- 331/332/338/306：低频来源统一进「其他来源」父组（与成果页同一判定），有真实低频才出现；
         本面展开键与 Y/P/D 共用（单开），故子详情容器由 expandedKey 派生。 -->
    <OtherSourcesGroup
      :items="otherItems"
      :open="otherOpen"
      :expanded="otherExpanded"
      :head-scroll-getter="headScrollGetter"
      @toggle-open="toggleOther"
      @toggle-item="toggle"
    />
  </div>
</template>

<script>
import OtherSourcesGroup from './OtherSourcesGroup.vue';
import { scrollVisibility } from '../shell/scroll-visibility.js';
import { createOtherGroupOpen, createMainSourceOpen } from './other-sources-state.js';
import {
  initialSourceOpen, toggleSource, progressSourceAfterTaskSwitch, sourceAfterNewAnomaly,
} from './task-state.js';
import { SOURCE_LABELS, SOURCE_ID_LABEL, SOURCE_ANOMALY } from './labels.js';
import {
  sourceDetailFields, SOURCE_FIELDS, SOURCE_UID_STATES, sourceFieldText, uidStateText, pixivImpactText,
} from './source-labels.js';

export default {
  name: 'TaskSourceProgress',
  components: { OtherSourcesGroup },
  directives: { scrollVisibility },
  // 306：本面只取父组开合共享实现；子详情按本面局部单开规则。
  // 338/339：当前展开键存会话态单一权威，组件重建后读初值（见 created）。
  mixins: [createOtherGroupOpen('progress'), createMainSourceOpen('progress')],
  props: {
    // task-view.js sourceProgress：Y/P/D 三条，字段无可靠事实一律 null。
    sources: { type: Array, default: () => [] },
    // 任务切换的标识（297/298：切任务重判次级来源展开键）。
    taskId: { type: Number, default: null },
    // 290：右栏滚动容器取值函数（由 TaskDetail 下发；本组件不持有滚动容器）。
    getScrollContainer: { type: Function, default: null },
  },
  data() {
    return {
      SOURCE_LABELS,
      SOURCE_ID_LABEL,
      SOURCE_ANOMALY,
      SOURCE_FIELDS,
      SOURCE_UID_STATES,
      uidStateText,
    };
  },
  computed: {
    // 332：主/其他由服务端 main 标记唯一给出；主来源按服务端登记序纵排，本组件不再过滤。
    mainSources() {
      return this.sources.filter((s) => s.main);
    },
    otherItems() {
      return this.sources
        .filter((s) => !s.main)
        .map((s) => ({
          key: s.key,
          label: SOURCE_LABELS[s.key] ?? s.key,
          summary: `${SOURCE_FIELDS.checked} ${this.display(s, 'checked')}`,
          // 304（G304[1]）：低频来源与主来源同一字段集（进度、候选/待处理、UID 状态…），
          // 不因来源不同缩减字段；无真实项一律显示未知，不以 0 代。
          detail: [
            ...Object.entries(this.sourceFields(s)).map(([k, label]) => ({
              key: k,
              label,
              text: this.display(s, k),
            })),
            { key: 'uidStates', label: SOURCE_UID_STATES, text: uidStateText(s.uidStates) },
          ],
        }));
    },
    // 306：通用父组只呈现「当前展开键属于低频来源」这一种情况；其余时候没有低频详情展开。
    otherExpanded() {
      if (this.expandedKey == null) return [];
      return this.otherItems.some((item) => item.key === this.expandedKey) ? [this.expandedKey] : [];
    },
  },
  created() {
    // 290/291：首次打开进度组＝有可信异常按 Y>P>D 自动展开一个，无异常则次级全收起。
    // 338/339：切任务经 TasksPage.selectTask 的 detail=null 空窗会销毁本组件，
    //   expandedKey 现在读会话态单一权威（createMainSourceOpen）；重建后按 task-state.js
    //   的统一判定读会话初值（异常优先→同类继承→低频清空），不另写继承状态机。
    const previous = this.expandedKey;
    this.expandedKey = previous === null
      ? initialSourceOpen(this.sources)
      : progressSourceAfterTaskSwitch(previous, this.sources);
  },
  watch: {
    // 297/298/311/312/352：跨任务切换——新任务异常优先，其次沿用已开的主来源，都不满足全收起；
    // 低频来源子详情不继承（G352）。
    taskId() {
      this.expandedKey = progressSourceAfterTaskSwitch(this.expandedKey, this.sources);
    },
    // 294/295/308/309/310：同任务运行时新可信异常——手动查看不抢占，全收起才按 Y>P>D 自动展开；
    // 296：本组件不做任何 scrollIntoView／锚定，展开不改变右侧浏览位置。
    sources() {
      this.expandedKey = sourceAfterNewAnomaly(
        this.expandedKey,
        this.expandedKey !== null,
        this.sources,
      );
    },
  },
  methods: {
    sourceFieldText,
    sourceFields(source) {
      return sourceDetailFields(SOURCE_FIELDS, source);
    },
    // 290：只有当前展开来源的标题入口绑定滚动显隐；其余入口常显。
    headScrollGetter(key) {
      return () => (this.expandedKey === key && this.getScrollContainer != null
        ? this.getScrollContainer()
        : null);
    },
    // 292/293/306：主来源与低频来源共用的单开切换——点新替换旧、再点当前收起到零。
    toggle(key) {
      this.expandedKey = toggleSource(this.expandedKey, key);
    },
    // 333/336/337 的 toggleOther 由 other-sources-state.js 的父组共享实现提供。
    // 135—142/203：字段展示文本统一由 source-labels.js 给出（枚举键→用词、时间/比例格式化单处实现）。
    // 140 的处置说明由同一聚合状态派生，不在载荷里重复一份影响文案。
    display(source, key) {
      if (key === 'impact') return pixivImpactText(source.aggregateState);
      return sourceFieldText(key, source[key]);
    },
  },
};
</script>

<style scoped>
.tsp {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
/* 290：来源纵向分组，独立边框与卡间距（不并入零间距连续卡）。 */
.tsp__src {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: var(--dash-gap);
}
.tsp__head {
  transition: opacity var(--dash-motion) ease-out;
  display: flex;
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
.tsp__name {
  font-weight: 600;
}
.tsp__id,
.tsp__anomaly {
  font-size: var(--dash-control-size);
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 0 6px;
}
.tsp__arrow {
  margin-left: auto;
  opacity: 0.7;
}
/* 290：当前来源标题下滑隐藏（透明保持布局，不收起已展开内容）。 */
.tsp__head.sv-hidden {
  opacity: 0;
  pointer-events: none;
}
.tsp__body {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.tsp__field {
  display: flex;
  flex-wrap: wrap;
  gap: var(--dash-gap);
  font-size: var(--dash-control-size);
  word-break: break-all;
}
.tsp__field-label {
  opacity: 0.8;
  min-width: 96px;
}
.tsp__field-value {
  flex: 1 1 auto;
}
</style>
