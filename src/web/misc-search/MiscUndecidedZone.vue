<template>
  <!-- seq 524/525 未核实区（未找到/冲突/失败）：每行都有「进入既有核实」入口，
       冲突行可直接打开证据（详情里的候选逐条可见）。 -->
  <section class="zone" :data-testid="`misc-search-zone-${zoneKey}`">
    <div class="zone__head">
      <span class="zone__title">{{ title }}</span>
      <span class="zone__count" :data-testid="`misc-search-count-${zoneKey}`">{{ count }}</span>
    </div>
    <div
      v-for="image in images"
      :key="image.imageId"
      class="zone__row"
      :data-image-id="image.imageId"
    >
      <MiscImageRow :batch-id="batchId" :image="image" @select="$emit('select', $event)" />
      <button
        type="button"
        class="zone__verify"
        data-testid="misc-search-verify-entry"
        :data-image-id="image.imageId"
        :title="image.verifyAction.hint"
        @click="$emit('verify', image)"
      >{{ image.verifyAction.label }}</button>
    </div>
    <div v-if="images.length === 0" class="zone__empty">本区暂无图片</div>
  </section>
</template>

<script>
import MiscImageRow from './MiscImageRow.vue';

export default {
  name: 'MiscUndecidedZone',
  components: { MiscImageRow },
  props: {
    batchId: { type: [Number, String], default: null },
    zoneKey: { type: String, required: true },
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
.zone__verify {
  flex: none;
  padding: 0 8px; /* 原件 L66 `.posts-image-wh{padding:0 8px}` */
  font: inherit;
  color: inherit;
  border: 1px solid var(--ms-border);
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
}
.zone__verify:hover {
  opacity: 0.8;
}
</style>
