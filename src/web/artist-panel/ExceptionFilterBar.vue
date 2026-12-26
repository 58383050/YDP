<template>
  <!-- seq 143/187：异常筛选生效时只在列表范围内显示符合条件（有待人工确认事项）的真实画师数，
       同一画师多个待办只计一次（计数由 ArtistPanel 的交集集合给出，本组件不重算）。
       读取失败不伪装成 0：无上次结果时如实说读取失败，有上次结果时标明显示的是上次结果。
       新增人数提示按 D017 归右侧通知栏（B08），本组件不承载任何新增提示。
       退出筛选只切模式，不改勾选、不发请求。 -->
  <div class="exception-bar" data-testid="exception-bar">
    <span class="exception-bar__label" data-testid="exception-count">{{ label }}</span>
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
    // 读取失败态（seq 187）：保持上次集合，同时把失败如实显示出来。
    error: { type: Boolean, default: false },
    // 是否已有过一次成功读取：决定失败时能否引用「上次 N 位」。
    loaded: { type: Boolean, default: false },
  },
  computed: {
    label() {
      if (this.error) {
        return this.loaded ? `待人工确认读取失败（显示上次 ${this.count} 位）` : '待人工确认读取失败';
      }
      if (!this.loaded) return '待人工确认读取中…';
      return `待人工确认 ${this.count} 位画师`;
    },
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
