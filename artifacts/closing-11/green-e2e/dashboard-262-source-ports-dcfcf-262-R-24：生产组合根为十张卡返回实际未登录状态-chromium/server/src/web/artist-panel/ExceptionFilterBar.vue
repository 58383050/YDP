<template>
  <!-- seq 143/187：异常筛选生效时只在列表范围内显示符合条件（有待人工确认事项）的真实画师数，
       同一画师多个待办只计一次（计数由 ArtistPanel 的交集集合给出，本组件不重算）。
       新增待办/新增人数提示按 D017 归右侧通知栏（B08），左侧不另弹一套。
       退出筛选只切模式，不改勾选、不发请求。 -->
  <div class="exception-bar" data-testid="exception-bar">
    <span class="exception-bar__label" data-testid="exception-count">待人工确认 {{ count }} 位画师</span>
    <button
      type="button"
      class="exception-bar__exit"
      data-testid="exception-exit"
      @click="$emit('exit')"
    >退出筛选</button>
  </div>
</template>

<script>
export default {
  name: 'ExceptionFilterBar',
  props: {
    count: { type: Number, default: 0 },
  },
};
</script>

<style scoped>
.exception-bar {
  display: flex;
  align-items: center;
  gap: var(--ap-gap);
  padding: var(--ap-gap);
  border-bottom: 1px solid var(--ap-border);
  font-size: var(--ap-control-size);
}
.exception-bar__label {
  white-space: nowrap;
}
.exception-bar__exit {
  margin-left: auto;
  padding: 2px 8px;
  font: inherit;
  font-size: var(--ap-control-size);
  color: inherit;
  border: 1px solid var(--ap-border);
  border-radius: var(--ap-radius);
  background: transparent;
  cursor: pointer;
}
</style>
