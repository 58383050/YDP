<template>
  <div class="rule" :class="{ nested: depth, muted: value.enabled === false }" :style="{ '--indent': depth > 4 ? '2px' : '9px' }">
    <div :key="value.kind" class="controls">
      <label v-if="showToggle">
        <input type="checkbox" :checked="value.enabled !== false" @change="update({ enabled: $event.target.checked })" />
        {{ value.kind === 'group' || value.child?.kind === 'group' ? '启用组' : '启用' }}
      </label>
      <select v-if="value.kind === 'group'" aria-label="组内关系" :value="value.op" @change="update({ op: $event.target.value })">
        <option value="and">与 · 全部满足</option>
        <option value="or">或 · 任一满足</option>
      </select>
      <template v-else-if="value.kind === 'cmp'">
        <select aria-label="尺寸方向" :value="value.axis" @change="update({ axis: $event.target.value })">
          <option value="width">宽度</option>
          <option value="height">高度</option>
        </select>
        <select aria-label="比较符" :value="value.op" @change="update({ op: $event.target.value })">
          <option value="gte">≥</option>
          <option value="eq">=</option>
          <option value="lte">≤</option>
        </select>
        <input type="number" min="0" step="1" required placeholder="像素" aria-label="像素值"
          :value="value.value" @input="update({ value: $event.target.value === '' ? null : $event.target.valueAsNumber })" />
        <span>px</span>
      </template>
      <strong v-else>非 · 排除下列条件</strong>
      <button v-if="value.kind === 'not'" type="button" @click="unwrap">取消取非</button>
      <button v-else type="button" :disabled="value.enabled === false" title="排除满足此项的图片"
        @click="$emit('input', { kind: 'not', child: value })">取非</button>
      <button v-if="removable" type="button" @click="$emit('remove')">删除</button>
    </div>
    <template v-if="value.kind === 'group'">
      <small v-if="!value.children.length">空组匹配全部尺寸</small>
      <ResolutionNode v-for="(child, index) in value.children" :key="index" :value="child" :depth="depth + 1"
        removable @input="update({ children: value.children.with(index, $event) })"
        @remove="update({ children: value.children.toSpliced(index, 1) })" />
    </template>
    <ResolutionNode v-else-if="value.kind === 'not'" :value="value.child" :depth="depth + 1"
      @input="update({ child: $event })" />
    <div v-if="value.kind === 'group' || !depth" class="controls add">
      <button type="button" @click="add({ kind: 'cmp', axis: 'width', op: 'gte', value: null })">＋ 添加条件</button>
      <button type="button" @click="add(resolutionGroup())">＋ 添加组</button>
    </div>
  </div>
</template>

<script>
export function resolutionGroup(children = []) {
  return { kind: 'group', enabled: true, op: 'and', children };
}

export default {
  name: 'ResolutionNode',
  props: {
    value: { type: Object, required: true },
    depth: { type: Number, default: 0 },
    removable: Boolean,
  },
  computed: {
    showToggle() {
      // 取非后开关放在外层。单独关闭内部条件会让「非」把放行反转成拒绝。
      if (this.value.enabled === false) return true;
      return this.value.kind !== 'cmp' && (!this.depth || this.removable);
    },
  },
  methods: {
    resolutionGroup,
    update(fields) {
      this.$emit('input', { ...this.value, ...fields });
    },
    unwrap() {
      const { child, enabled } = this.value;
      this.$emit('input', enabled === false ? { ...child, enabled } : child);
    },
    add(node) {
      // 偏好包的根也可能是单个比较或取非。仅在追加同级项时创建外层与组。
      if (this.value.kind === 'group') this.update({ children: [...this.value.children, node] });
      else this.$emit('input', resolutionGroup([this.value, node]));
    },
  },
};
</script>

<style scoped>
.rule {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}
.nested {
  padding-left: var(--indent);
  border-left: 2px solid var(--st-border);
}
.controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}
.muted > .controls { opacity: .65; }
label, button, select { cursor: pointer; }
select, input[type="number"], button {
  min-height: 32px;
  padding: 3px 5px;
  background: var(--st-surface);
  border: 1px solid var(--st-border);
  border-radius: var(--st-radius);
  color: inherit;
}
select { appearance: auto; }
option { background: var(--st-surface); }
input[type="number"] { width: 5.5em; }
button:hover { border-color: currentColor; }
button:disabled { cursor: default; opacity: .5; }
.add button { border-style: dashed; }
</style>
