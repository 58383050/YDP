<template>
  <!-- 保留边缘节点，让侧栏宿主接收从触发区直接移出的事件。 -->
  <div class="viewport-edge" :class="'viewport-edge--' + side" :style="edgeStyle"
    aria-hidden="true" @mouseenter="$emit('enter')" />
</template>

<script>
import tokens from './tokens.json';

export default {
  name: 'ViewportEdge',
  props: { side: { type: String, required: true } },
  computed: {
    edgeStyle() {
      return { top: `${tokens.layout.appBarHeightPx}px` };
    },
  },
};
</script>

<style scoped>
.viewport-edge {
  display: none;
}
@media (any-hover: hover) {
  .viewport-edge {
    display: block;
    position: fixed;
    bottom: 0;
    width: 1px;
    z-index: 5;
  }
}
.viewport-edge--left { left: 0; }
.viewport-edge--right { right: 0; z-index: 8; }
</style>
