<template>
  <!-- seq 506：标题/搜索/排序/已选与操作区随画师列表真实滚动方向显隐（下滑收起、上滑显露）；
       输入聚焦、输入法组合、排序/选择控件操作中不因滚动或重渲染收起（不吞字符、不丢焦点）。
       本组件只处理本列表自身的方向事件（由 ArtistPanel 从列表滚动容器传入），内部浮层与
       瀑布流滚动不参与判定。 -->
  <div
    class="panel-header"
    :class="{ 'panel-header--hidden': hidden && !protectedFocus }"
    data-testid="panel-header"
    @focusin="focused = true"
    @focusout="onFocusOut"
  >
    <div class="panel-header__title-row">
      <span class="panel-header__title" data-testid="panel-title">画师</span>
      <span class="panel-header__counts" data-testid="selected-counts">{{ countsText }}</span>
      <button
        type="button"
        class="panel-header__action"
        :class="{ 'panel-header__action--on': mode === 'exception' }"
        data-testid="exception-entry"
        :aria-pressed="mode === 'exception' ? 'true' : 'false'"
        @click="$emit('exception')"
      >异常筛选</button>
      <button
        type="button"
        class="panel-header__close"
        data-testid="panel-close"
        aria-label="关闭画师侧栏"
        title="关闭"
        @click="$emit('close')"
      >×</button>
    </div>
    <div class="panel-header__query-row">
      <input
        class="panel-header__input"
        data-testid="panel-search"
        type="search"
        v-model="query"
        placeholder="画师名称 / 平台+UID / 主页 URL"
        aria-label="画师检索"
        @keydown.enter="submit"
        @compositionstart="composing = true"
        @compositionend="composing = false"
      />
      <button
        type="button"
        class="panel-header__action"
        data-testid="panel-search-submit"
        :disabled="busy"
        @click="submit"
      >搜索</button>
      <button type="button" class="panel-header__action" @click="focusLookup">本地反查</button>
      <select
        class="panel-header__sort"
        data-testid="panel-sort"
        :value="sort"
        aria-label="排序方式"
        @change="$emit('sort', $event.target.value)"
      >
        <option value="name">用户名</option>
        <option value="date">文件夹修改日期</option>
      </select>
    </div>
    <div v-if="lookupHint" class="panel-header__message" role="status">输入本地图片的作品号（如 pid123、yid123、did123），再点搜索。</div>
    <slot />
    <div v-if="message" class="panel-header__message" data-testid="panel-search-message" role="status">{{ message }}</div>
  </div>
</template>

<script>
export default {
  name: 'PanelHeader',
  props: {
    term: { type: String, default: '' },
    sort: { type: String, default: 'name' },
    mode: { type: String, default: 'search' },
    selectedTotal: { type: Number, default: 0 },
    selectedInFilter: { type: Number, default: 0 },
    filtering: { type: Boolean, default: false },
    hidden: { type: Boolean, default: false },
    busy: { type: Boolean, default: false },
    message: { type: String, default: '' },
  },
  data() {
    return { focused: false, composing: false, lookupHint: false };
  },
  computed: {
    query: {
      get() { return this.term; },
      set(text) { this.$emit('input', text); },
    },
    // seq 510：筛选生效时同时给出「已选总数 N」与「当前筛选内已选 M」；无筛选只给总数。
    countsText() {
      return this.filtering
        ? `已选总数 ${this.selectedTotal} · 当前筛选内已选 ${this.selectedInFilter}`
        : `已选 ${this.selectedTotal}`;
    },
    // 输入/输入法/控件操作期间不收起（seq 506(2)）。
    protectedFocus() {
      return this.focused || this.composing;
    },
  },
  methods: {
    focusLookup() {
      this.lookupHint = true;
      this.$emit('focus-search');
    },
    // 输入法组合中的回车属于「上屏确认」，不是提交检索（seq 506(2)）；组合结束后的回车才提交。
    submit(event) {
      if (this.composing || event.isComposing) return;
      event.preventDefault();
      this.lookupHint = false;
      this.$emit('submit', this.term);
    },
    onFocusOut(event) {
      // 焦点在头部内部移动不算离开（relatedTarget 仍在头部）。
      if (this.$el.contains(event.relatedTarget)) return;
      this.focused = false;
      this.lookupHint = false;
    },
  },
};
</script>

<style scoped>
.panel-header {
  display: flex;
  flex-direction: column;
  gap: var(--ap-gap);
  padding: var(--ap-gap);
  overflow: hidden;
  max-height: 200px;
  border-bottom: 1px solid var(--ap-border);
  background: var(--ap-surface);
  transition: max-height var(--ap-motion) ease-out;
}
.panel-header--hidden {
  max-height: 0;
  padding-top: 0;
  padding-bottom: 0;
  border-bottom: 0;
}
.panel-header__title-row,
.panel-header__query-row {
  display: flex;
  align-items: center;
  gap: var(--ap-gap);
  min-width: 0;
}
.panel-header__title {
  font-size: var(--ap-title-size);
  white-space: nowrap;
}
.panel-header__counts {
  font-size: var(--ap-control-size);
  opacity: 0.8;
  white-space: nowrap;
}
.panel-header__action,
.panel-header__close {
  padding: 2px 8px;
  font: inherit;
  font-size: var(--ap-control-size);
  color: inherit;
  border: 1px solid var(--ap-border);
  border-radius: var(--ap-radius);
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
}
.panel-header__action--on {
  border-color: currentColor;
}
.panel-header__close {
  margin-left: auto;
  border: 0;
  font-size: var(--ap-body-size);
}
.panel-header__input {
  flex: 1 1 auto;
  min-width: 0;
  padding: 4px 8px;
  font: inherit;
  font-size: var(--ap-control-size);
  color: inherit;
  border: 1px solid var(--ap-border);
  border-radius: var(--ap-radius);
  background: var(--ap-bg);
}
.panel-header__sort {
  appearance: auto;
  padding: 4px;
  font: inherit;
  font-size: var(--ap-control-size);
  border: 1px solid var(--ap-border);
  border-radius: var(--ap-radius);
  background: var(--ap-bg);
  color: inherit;
}
.panel-header__message {
  font-size: var(--ap-control-size);
}
</style>
