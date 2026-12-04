<template>
  <!-- seq 526：未处理区只展示尚未推进的图片；继续处理走页面「继续反查」，
       不给未处理项伪造人工核实入口。 -->
  <section class="zone" data-testid="misc-search-zone-pending">
    <div class="zone__head">
      <span class="zone__title">{{ title }}</span>
      <span class="zone__count" data-testid="misc-search-count-pending">{{ count }}</span>
    </div>
    <div
      v-for="image in images"
      :key="image.imageId"
      class="zone__row"
      :data-image-id="image.imageId"
    >
      <MiscImageRow :batch-id="batchId" :image="image" @select="$emit('select', $event)" />
    </div>
    <div v-if="images.length === 0" class="zone__empty">本区暂无图片</div>
  </section>
</template>

<script>
import MiscImageRow from './MiscImageRow.vue';

export default {
  name: 'MiscPendingZone',
  components: { MiscImageRow },
  props: {
    batchId: { type: [Number, String], default: null },
    title: { type: String, required: true },
    count: { type: Number, required: true },
    images: { type: Array, required: true },
  },
};
</script>

<style scoped>
.zone {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
  border: 1px solid var(--ms-border);
  border-radius: 4px;
  background: var(--ms-bg);
}
.zone__head {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.zone__title {
  font-size: var(--ms-title-size);
}
.zone__count {
  margin-left: auto;
}
.zone__row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.zone__row > :first-child {
  flex: 1 1 auto;
  min-width: 0;
}
</style>
