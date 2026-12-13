<template>
  <!-- 一张通知卡（seq 1055—1058）：单对象直接显示；同类多对象折叠为分组，各对象状态独立（N10）。
       只有带处理入口的对象渲染为按钮（N11）；本组件只呈现并上抛动作，不改任何数据。 -->
  <article class="nfu" data-testid="notification-unit" :data-code="unit.key">
    <div class="nfu__head" :data-visibility-key="unit.key">
      <component
        :is="headAction ? 'button' : 'div'"
        :type="headAction ? 'button' : null"
        class="nfu__main"
        :class="{ 'nfu__main--entry': headAction }"
        data-testid="notification-main"
        @click="activate(headAction)"
      >
        <span class="nfu__label">{{ unit.label }}</span>
        <span v-if="unit.unread" class="nf-badge" data-testid="notification-unread">未读</span>
        <span class="nfu__detail" data-testid="notification-detail">{{ headDetail }}</span>
      </component>
      <button
        v-if="group"
        type="button"
        class="nf-btn"
        data-testid="notification-group-toggle"
        :aria-expanded="unit.open ? 'true' : 'false'"
        @click="$emit('toggle', unit.key)"
      >{{ unit.open ? '收起' : '展开' }}</button>
      <button
        v-else-if="unit.entries[0].solved"
        type="button"
        class="nf-btn"
        data-testid="notification-clear"
        @click="$emit('clear', [unit.entries[0].key])"
      >清理</button>
    </div>
    <ul v-if="group && unit.open" class="nfu__list">
      <li v-for="row in rows" :key="row.key" class="nfu__row" data-testid="notification-row">
        <component
          :is="row.action ? 'button' : 'div'"
          :type="row.action ? 'button' : null"
          class="nfu__main"
          :class="{ 'nfu__main--entry': row.action }"
          data-testid="notification-row-main"
          @click="activate(row.action)"
        >{{ row.text }}</component>
        <button
          v-if="row.solved"
          type="button"
          class="nf-btn"
          data-testid="notification-row-clear"
          @click="$emit('clear', [row.key])"
        >清理</button>
      </li>
    </ul>
  </article>
</template>

<script>
import { entryActionOf } from './notification-targets.js';
import { subjectOf, detailOf } from './notification-text.js';

const textOfEntry = (entry, artists) => [subjectOf(entry, artists), detailOf(entry)].filter(Boolean).join(' · ');

export default {
  name: 'NotificationUnit',
  props: {
    artists: Array,
    unit: { type: Object, required: true },
  },
  computed: {
    group() {
      return this.unit.entries.length > 1;
    },
    headAction() {
      return this.group ? null : entryActionOf(this.unit.entries[0]);
    },
    // N16：分组显示当下仍未处理的数量，全部完成后原地显示已解决。
    headDetail() {
      if (!this.group) return textOfEntry(this.unit.entries[0], this.artists);
      const pending = this.unit.entries.filter((entry) => !entry.solved).length;
      return pending > 0 ? `待处理 ${pending} 项` : '已解决';
    },
    rows() {
      return this.unit.entries.map((entry) => ({
        key: entry.key,
        solved: entry.solved,
        action: entryActionOf(entry),
        text: textOfEntry(entry, this.artists),
      }));
    },
  },
  methods: {
    activate(action) {
      if (action) this.$emit('activate', action);
    },
  },
};
</script>

<style scoped>
.nfu {
  padding: 6px 10px; /* 原件 63 行 `#enter-masonry{padding:6px 10px}` */
  border-radius: 4px; /* 原件 66 行 `.virtual-waterfall .posts-image-card{border-radius:4px!important}` */
  background: #eaf1fb; /* 原件 66 行 `.app-bar-tag-input .v-input input{background-color:#eaf1fb}` */
}
.theme--dark .nfu {
  background: #1e1e1e; /* 与审核工作台暗色反馈条底同值 */
}
.nfu__head,
.nfu__row {
  display: flex;
  align-items: center;
  gap: 8px; /* 原件 66 行 `.justified-container{gap:8px}` */
}
.nfu__main {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 0;
  font: inherit;
  color: inherit;
  text-align: left;
  border: 0;
  background: transparent;
}
.nfu__main--entry {
  cursor: pointer;
}
.nfu__main--entry:hover {
  opacity: 0.8; /* 原件 63 行 `#enter-masonry:hover{opacity:.8}` */
}
.nfu__label {
  font-weight: 600;
}
.nfu__detail {
  font-size: 13px; /* 原件 63 行 `#enter-masonry{font-size:13px}`（辅助文字） */
  word-break: break-all;
}
.nfu__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
}
</style>
