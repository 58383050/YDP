<template>
  <!-- B06 M4（795/796/804—809）：无本地文件补回清单与跨筛选勾选操作区。
       只按服务端 facts 展示可确定历史与来源链接；默认全不勾选；全选/取消仅作用于当前筛选可见项；
       「下载已勾选」直接提交全部已选（含当前筛选外已选），无二次确认弹窗。 -->
  <section class="rs-section" data-testid="restore-missing-section">
    <div class="rs-bar">
      <button
        v-for="f in filters"
        :key="f.value"
        type="button"
        class="rs-btn"
        :class="{ 'rs-btn--on': filter === f.value }"
        :data-testid="`restore-filter-${f.value}`"
        @click="filter = f.value"
      >{{ f.label }}</button>
      <span class="rs-badge" data-testid="restore-selected-count">{{ selectionBadge }}</span>
      <button type="button" class="rs-btn" data-testid="restore-select-visible" @click="pick(selectVisible)">全选当前筛选</button>
      <button type="button" class="rs-btn" data-testid="restore-deselect-visible" @click="pick(deselectVisible)">取消当前筛选已选</button>
      <button type="button" class="rs-btn" data-testid="restore-clear-all" @click="clearAll">清空所有选择</button>
      <button type="button" class="rs-btn" data-testid="restore-download" :disabled="busy || summary.total === 0" @click="downloadSelected">
        下载已勾选（{{ summary.total }}）
      </button>
    </div>
    <RestoreGrid :items="visible" :selected="selected" @toggle="toggle" />
  </section>
</template>

<script>
import { getRestoreSelected, setRestoreSelected } from '../shell/store.js';
import { requestRestoreDownload } from './restore-api.js';
import {
  visibleItems,
  selectVisible,
  deselectVisible,
  toggleItem,
  summaryOf,
  downloadBody,
} from './restore-model.js';
import RestoreGrid from './RestoreGrid.vue';

export default {
  name: 'RestoreMissingList',
  components: { RestoreGrid },
  props: {
    items: { type: Array, default: () => [] },
  },
  data() {
    return {
      filter: 'all',
      filters: [
        { value: 'all', label: '全部' },
        { value: 'recorded', label: '有历史记录' },
        { value: 'never', label: '从未登记' },
      ],
      busy: false,
    };
  },
  computed: {
    selected() {
      return getRestoreSelected();
    },
    visible() {
      return visibleItems(this.items, this.filter);
    },
    summary() {
      return summaryOf(this.selected, this.visible);
    },
    selectionBadge() {
      const { total, visibleSelected } = this.summary;
      return `已选 ${total}（当前筛选 ${visibleSelected}/${this.visible.length}）`;
    },
  },
  methods: {
    selectVisible,
    deselectVisible,
    pick(change) {
      setRestoreSelected(change(getRestoreSelected(), this.visible));
    },
    toggle(item) {
      setRestoreSelected(toggleItem(getRestoreSelected(), item));
    },
    clearAll() {
      setRestoreSelected([]);
    },
    async downloadSelected() {
      this.busy = true;
      try {
        await requestRestoreDownload(downloadBody(getRestoreSelected(), this.items));
        setRestoreSelected([]);
        this.$emit('error', '');
      } catch (err) {
        this.$emit('error', String(err?.message ?? err));
      } finally {
        this.busy = false;
      }
      this.$emit('reload');
    },
  },
};
</script>

<style scoped>
.rs-section {
  display: flex;
  flex-direction: column;
  gap: var(--rs-gap);
}
.rs-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--rs-gap);
}
.rs-badge {
  opacity: 0.85;
}
.rs-btn {
  padding: 2px 8px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--rs-border);
  border-radius: var(--rs-radius);
  background: transparent;
  cursor: pointer;
}
.rs-btn--on {
  font-weight: 600;
  text-decoration: underline;
}
</style>
