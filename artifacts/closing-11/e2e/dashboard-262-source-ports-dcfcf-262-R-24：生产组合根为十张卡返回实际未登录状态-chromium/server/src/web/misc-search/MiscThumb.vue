<template>
  <!-- seq 524 逐图缩略图：地址只由 thumbUrlOf 构造（同源 /api/misc-search/.../thumb）。
       加载失败显示可区分状态（不是空白、不挂破图），失败态与成功态同尺寸占位。 -->
  <span class="thumb" :class="{ 'thumb--failed': failed }" data-testid="misc-thumb">
    <img
      v-if="!failed"
      class="thumb__img"
      :src="src"
      alt=""
      data-testid="misc-thumb-img"
      @error="failed = true"
    />
    <span v-else class="thumb__failed" data-testid="misc-thumb-failed">缩略图不可用</span>
  </span>
</template>

<script>
import { thumbUrlOf } from './misc-search-api.js';

export default {
  name: 'MiscThumb',
  props: {
    batchId: { type: [Number, String], required: true },
    imageId: { type: [Number, String], required: true },
  },
  data() {
    return { failed: false };
  },
  computed: {
    src() {
      return thumbUrlOf(this.batchId, this.imageId);
    },
  },
  watch: {
    imageId() {
      this.failed = false;
    },
  },
};
</script>

<style scoped>
/* 视觉取值：冻结原件 L66 `.justified-container .post-image{border-radius:4px}` 与
   `.posts-image-card{background-color:#dcdcdc}`；尺寸沿用原件缩略控件 28px 见方量级。 */
.thumb {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  overflow: hidden;
  border-radius: 4px;
  background: #dcdcdc;
  color: #000000de;
}
.thumb__img {
  /* 等比缩进 28px 方框（原件 .posts-image-card 的图片位同尺寸做法），不拉伸、不裁切。 */
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
}
.thumb__failed {
  padding: 2px 4px; /* 原件 L66 `.posts-image-type{padding:2px 4px}` */
  text-align: center;
  word-break: break-all;
}
</style>
