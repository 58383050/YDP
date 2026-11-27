<template>
  <!-- 341—347/359/380—384：批次总览之下的画师一级成果分组。
       343：初次进入每组默认收起，只显示可信摘要与实际来源提示；点击标题才展开完整来源成果。
       344/345：多画师可同时展开；同一画师再次点击仅收起自身，其他组不受影响。
       346：组顺序由服务端按既有画师列表稳定顺序给出，本组件不重排。
       347：只渲染服务端返回的真实参与画师（未参与者不在载荷内）。
       359：展开态按 artistId 记忆，搜索过滤只改可见性、不改展开态。 -->
  <div class="rag" data-testid="artist-groups">
    <article
      v-for="group in groups"
      :key="group.artistId"
      class="rag__group"
      data-testid="artist-group"
      :data-artist-id="group.artistId"
      :data-open="isOpen(group.artistId) ? '1' : '0'"
    >
      <button
        type="button"
        class="rag__head"
        data-testid="artist-group-head"
        :aria-expanded="isOpen(group.artistId) ? 'true' : 'false'"
        @click="$emit('toggle-artist', group.artistId)"
      >
        <span class="rag__name" data-testid="artist-group-name">{{ group.name }}</span>
        <span class="rag__summary" data-testid="artist-group-summary">{{ summaryText(group) }}</span>
        <span class="rag__sources" data-testid="artist-group-sources">{{ group.participated.join(' / ') }}</span>
      </button>
      <div v-if="isOpen(group.artistId)" class="rag__body" data-testid="artist-group-body">
        <div
          v-for="source in mainSources(group)"
          :key="source.key"
          class="rag__source"
          data-testid="artist-source"
          :data-source="source.key"
        >
          <div class="rag__source-head">{{ sourceLabel(source.key) }}</div>
          <div class="rag__fields">
            <span
              v-for="field in sourceFields(source)"
              :key="field.key"
              class="rag__field"
              :data-field="field.key"
            >{{ field.label }}：{{ field.text }}</span>
          </div>
        </div>
        <OtherSourcesGroup
          :items="otherItems(group)"
          :open="otherOpen"
          :expanded="otherExpanded[group.artistId] || []"
          @toggle-open="$emit('toggle-other')"
          @toggle-item="(key) => $emit('toggle-other-item', { artistId: group.artistId, key })"
        />
      </div>
    </article>
  </div>
</template>

<script>
import OtherSourcesGroup from './OtherSourcesGroup.vue';
import {
  KPI_LABELS,
  LAST_ROUND_DETAIL_FIELDS,
  RESULTS_UNKNOWN,
  SOURCE_LABELS,
} from './labels.js';
import { formatWithUnit } from './format.js';

// 342/331/332：主/其他分区由服务端 main 标记唯一给出（source-order），本组件不自带白名单。
const SOURCE_FIELDS = ['newPages', 'completeWorks', 'partialWorks', 'checked', 'retained', 'dupPages', 'pendingPages'];
const PAGE_FIELDS = new Set(['newPages', 'checked', 'retained', 'dupPages', 'pendingPages']);
const UNIT_OF = {
  newPages: KPI_LABELS.newPages.unit,
  completeWorks: KPI_LABELS.completeWorks.unit,
  partialWorks: KPI_LABELS.partialWorks.unit,
  checked: '条',
  retained: '条',
  dupPages: '页',
  pendingPages: '页',
};

export default {
  name: 'ResultsArtistGroups',
  components: { OtherSourcesGroup },
  props: {
    groups: { type: Array, default: () => [] },
    expanded: { type: Array, default: () => [] },
    otherOpen: { type: Boolean, default: false },
    otherExpanded: { type: Object, default: () => ({}) },
  },
  methods: {
    isOpen(artistId) {
      return this.expanded.includes(artistId);
    },
    sourceLabel(key) {
      return SOURCE_LABELS[key] ?? key;
    },
    textOf(value, unit) {
      return formatWithUnit(value, unit) ?? RESULTS_UNKNOWN;
    },
    // 343：摘要＝本批次可信简洁成果（未知不冒 0）。
    summaryText(group) {
      const parts = [
        `${KPI_LABELS.newPages.label} ${this.textOf(group.summary.newPages, KPI_LABELS.newPages.unit)}`,
        `${KPI_LABELS.completeWorks.label} ${this.textOf(group.summary.completeWorks, KPI_LABELS.completeWorks.unit)}`,
        `${KPI_LABELS.partialWorks.label} ${this.textOf(group.summary.partialWorks, KPI_LABELS.partialWorks.unit)}`,
      ];
      return parts.join(' · ');
    },
    mainSources(group) {
      return group.sources.filter((source) => source.main);
    },
    otherItems(group) {
      return group.sources
        .filter((source) => !source.main)
        .map((source) => ({
          key: source.key,
          label: this.sourceLabel(source.key),
          summary: `${KPI_LABELS.newPages.label} ${this.textOf(source.newPages, UNIT_OF.newPages)}`,
          detail: this.sourceFields(source),
        }));
    },
    sourceFields(source) {
      return SOURCE_FIELDS.map((key) => ({
        key,
        label: LAST_ROUND_DETAIL_FIELDS[key],
        text: this.textOf(source[key], UNIT_OF[key] ?? (PAGE_FIELDS.has(key) ? '页' : '个')),
      }));
    },
  },
};
</script>

<style scoped>
.rag {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.rag__group {
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
}
.rag__head {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px var(--dash-gap);
  width: 100%;
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  background: transparent;
  border: 0;
  padding: 6px 8px;
  cursor: pointer;
  text-align: left;
}
.rag__name {
  font-weight: 600;
}
.rag__summary {
  opacity: 0.8;
}
.rag__sources {
  margin-left: auto;
  opacity: 0.65;
  font-size: 12px;
}
.rag__body {
  padding: 0 8px 8px;
}
.rag__source {
  padding: 4px 0;
  border-top: 1px solid var(--dash-border);
}
.rag__source-head {
  font-weight: 600;
  font-size: var(--dash-control-size);
}
.rag__fields {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  font-size: 12px;
  opacity: 0.9;
}
</style>
