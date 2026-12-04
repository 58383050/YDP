<template>
  <!-- B07 M3（503）：补回清单的主视图＝缩略图卡片网格；筛选与勾选语义由上层持有。 -->
  <ul class="rs-grid" data-testid="restore-missing-list">
    <RestoreCard
      v-for="item in items"
      :key="keyOf(item)"
      :item="item"
      :checked="selected.includes(keyOf(item))"
      @toggle="$emit('toggle', $event)"
    />
    <li v-if="items.length === 0" class="rs-grid__empty">当前筛选下没有无本地文件的作品</li>
  </ul>
</template>

<script>
import { itemKey } from './restore-model.js';
import RestoreCard from './RestoreCard.vue';

export default {
  name: 'RestoreGrid',
  components: { RestoreCard },
  props: {
    items: { type: Array, required: true },
    selected: { type: Array, required: true },
  },
  methods: {
    keyOf: itemKey,
  },
};
</script>

<style scoped>
.rs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(11em, 1fr));
  gap: var(--rs-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}
.rs-grid__empty {
  grid-column: 1 / -1;
  opacity: 0.85;
}
</style>
