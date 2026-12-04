<template>
  <!-- seq 524 图行：缩略图 + 本地相对路径 + 状态。点击交给页面打开详情（只读，不动作）。 -->
  <button
    type="button"
    class="row"
    data-testid="misc-search-image"
    :data-image-id="image.imageId"
    @click="$emit('select', image)"
  >
    <MiscThumb :batch-id="batchId" :image-id="image.imageId" />
    <span class="row__path">{{ image.relPath }}</span>
    <span class="row__status">{{ image.statusLabel }}</span>
  </button>
</template>

<script>
import MiscThumb from './MiscThumb.vue';

export default {
  name: 'MiscImageRow',
  components: { MiscThumb },
  props: {
    batchId: { type: [Number, String], required: true },
    image: { type: Object, required: true },
  },
};
</script>

<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: 8px; /* 原件 L66 `.justified-container{gap:8px}` */
  padding: 0 8px; /* 原件 L66 `.posts-image-wh{padding:0 8px}` */
  font: inherit;
  text-align: left;
  color: inherit;
  border: 1px solid var(--ms-border);
  border-radius: 4px; /* 原件 L66 `.post-image{border-radius:4px}` */
  background: var(--ms-bg);
  cursor: pointer;
}
.row__path {
  flex: 1 1 auto;
  word-break: break-all;
}
.row__status {
  flex: none;
}
</style>
