<template>
  <!-- 385/387/413/420/421/425：单条新增画师轻提示。
       每画师一条、可点击定位；超长名称单行省略并以 title 提供完整可信名称；
       无关闭按钮（420）；失败态原位单行替换文案（422），仍可点击重试（424）。 -->
  <button
    type="button"
    class="ti"
    data-testid="new-artist-toast"
    :data-artist-id="toast.artistId"
    :data-toast-id="toast.artistId"
    :data-failed="toast.failed ? '1' : '0'"
    @click="$emit('locate')"
    @mouseenter="$emit('hover', true)"
    @mouseleave="$emit('hover', false)"
  >
    <span class="ti__name" data-testid="new-artist-toast-name" :title="toast.name">{{ text }}</span>
  </button>
</template>

<script>
import { NEW_ARTIST_TOAST, TOAST_LOCATE_FAILED } from '../labels.js';

export default {
  name: 'ToastItem',
  props: {
    toast: { type: Object, required: true }, // { artistId, name, failed }
  },
  computed: {
    text() {
      return this.toast.failed ? TOAST_LOCATE_FAILED : NEW_ARTIST_TOAST(this.toast.name);
    },
  },
};
</script>

<style scoped>
.ti {
  display: flex;
  align-items: center;
  width: 100%;
  height: var(--toast-h);
  box-sizing: border-box;
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  background: transparent;
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 0 8px;
  cursor: pointer;
  text-align: left;
  /* 425：悬停轻微主题协调背景高亮，离开恢复（不扩外框/行高）。 */
  transition: background-color var(--dash-motion) ease-out;
}
.ti:hover {
  background: var(--dash-surface);
}
/* 413：超长名称单行省略，不换行/不撑高。 */
.ti__name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  min-width: 0;
}
</style>
