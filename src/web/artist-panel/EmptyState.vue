<template>
  <!-- seq 509：普通搜索无匹配时，在画师列表可视内容区中央显示明确提示与「清空搜索」；
       零数据 / 加载中 / 读取失败 / 筛选无匹配四类严格区分，不把失败伪装成空库。 -->
  <div class="empty-state" :style="cssVars" data-testid="empty-state" :data-kind="kind">
    <p class="empty-state__text" data-testid="empty-text">{{ text }}</p>
    <button
      v-if="kind === 'no-match'"
      type="button"
      class="empty-state__action"
      data-testid="empty-clear"
      @click="$emit('clear')"
    >清空搜索</button>
    <button
      v-if="kind === 'error'"
      type="button"
      class="empty-state__action"
      data-testid="empty-retry"
      @click="$emit('retry')"
    >重试</button>
    <button
      v-if="kind === 'empty-library'"
      type="button"
      class="empty-state__action"
      data-testid="empty-add"
      @click="$emit('focus-search')"
    >用搜索框添加</button>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';

export default {
  name: 'EmptyState',
  props: {
    // loading | error | ready
    state: { type: String, default: 'ready' },
    // search | exception
    mode: { type: String, default: 'search' },
    term: { type: String, default: '' },
    hasArtists: { type: Boolean, default: true },
    // 读取失败的真实原因（组件不自行编造文案）。
    errorText: { type: String, default: '画师记录读取失败' },
  },
  computed: {
    kind() {
      if (this.state === 'loading') return 'loading';
      if (this.state === 'error') return 'error';
      if (!this.hasArtists) return 'empty-library';
      if (this.mode === 'exception') return 'exception-empty';
      return 'no-match';
    },
    text() {
      switch (this.kind) {
        case 'loading':
          return '正在加载画师记录…';
        case 'error':
          return this.errorText;
        case 'empty-library':
          return '尚未添加画师';
        case 'exception-empty':
          return '当前没有需要人工确认的画师';
        default:
          return this.term ? '没有找到匹配的画师' : '没有可显示的画师';
      }
    },
    cssVars() {
      return {
        '--es-border': tokens.colors.light.border,
        '--es-radius': `${tokens.layout.radiusPx}px`,
        '--es-control-size': `${tokens.layout.controlFontSizePx}px`,
      };
    },
  },
};
</script>

<style scoped>
.empty-state {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--ap-gap);
  padding: var(--ap-gap);
  pointer-events: none;
}
.empty-state__text {
  margin: 0;
  font-size: var(--ap-control-size);
}
.empty-state__action {
  padding: 2px 8px;
  font: inherit;
  font-size: var(--es-control-size);
  color: inherit;
  border: 1px solid var(--es-border);
  border-radius: var(--es-radius);
  background: transparent;
  cursor: pointer;
  pointer-events: auto;
}
</style>
