<template>
  <!-- 331—340：全 UI 统一「其他来源」总分组（成果页画师组内实例）。
       334：当前对象没有真实低频来源记录时整组不渲染（无空标题/占位框）。
       333：有真实记录时默认收起，仅显示紧凑标题与可核实来源数量；点击标题才展开。
       335：组内逐源纵向一行一个（不并排/不两列网格）。
       336/337：各来源详情可同时展开；再次点击某条仅收起其自身，其余保持原展开态。
       340：来源顺序由调用方按正式登记稳定顺序传入（不按抓取时间换位）。 -->
  <section
    v-if="items.length > 0"
    class="osg"
    data-testid="other-sources"
    :data-open="open ? '1' : '0'"
  >
    <button
      type="button"
      class="osg__head"
      data-testid="other-sources-header"
      :aria-expanded="open ? 'true' : 'false'"
      @click="$emit('toggle-open')"
    >
      <span class="osg__title">{{ title }}</span>
      <span class="osg__count" data-testid="other-sources-count">{{ items.length }}</span>
    </button>
    <div v-show="open" class="osg__body" data-testid="other-sources-body">
      <div v-for="item in items" :key="item.key" class="osg__item" :data-source="item.key">
        <button
          v-scroll-visibility="rowScrollGetter(item.key)"
          type="button"
          class="osg__row"
          data-testid="other-source-row"
          :aria-expanded="expanded.includes(item.key) ? 'true' : 'false'"
          @click="$emit('toggle-item', item.key)"
        >
          <span class="osg__name">{{ item.label }}</span>
          <span class="osg__summary">{{ item.summary }}</span>
        </button>
        <dl v-if="expanded.includes(item.key)" class="osg__detail" data-testid="other-source-detail">
          <div v-for="field in item.detail" :key="field.key" class="osg__field">
            <dt>{{ field.label }}</dt>
            <dd>{{ field.text }}</dd>
          </div>
        </dl>
      </div>
    </div>
  </section>
</template>

<script>
import { scrollVisibility } from '../shell/scroll-visibility.js';
import { OTHER_GROUP } from './labels.js';

export default {
  name: 'OtherSourcesGroup',
  directives: { scrollVisibility },
  props: {
    items: { type: Array, default: () => [] }, // [{ key, label, summary, detail: [{ key, label, text }] }]
    open: { type: Boolean, default: false },
    expanded: { type: Array, default: () => [] },
    // G304[2]：按 key 取「当前展开来源滚动容器」的取值函数（由调用方下发）。
    // 本组件不存「当前来源」状态、不建第二套开合状态机，只按 item.key 调用该函数。
    // 无下发时各行取值为空容器＝常显（成果页/最近一轮/历史面保持既有行为）。
    headScrollGetter: { type: Function, default: null },
  },
  data() {
    return { title: OTHER_GROUP };
  },
  methods: {
    // 指令值＝返回滚动容器的 getter；只有调用方判定为当前展开来源时才返回容器，
    // 每行一个独立 el／独立指令状态，故各来源互不影响、不共用整组显隐状态。
    rowScrollGetter(key) {
      return this.headScrollGetter != null ? this.headScrollGetter(key) : () => null;
    },
  },
};
</script>

<style scoped>
.osg {
  border-top: 1px solid var(--dash-border);
  margin-top: var(--dash-gap);
}
.osg__head {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  background: transparent;
  border: 0;
  padding: 4px 0;
  cursor: pointer;
  text-align: left;
}
.osg__count {
  opacity: 0.7;
}
.osg__body {
  display: flex;
  flex-direction: column; /* 335：逐源纵向，一行一个 */
}
.osg__row {
  display: flex;
  align-items: baseline;
  gap: var(--dash-gap);
  width: 100%;
  font: inherit;
  font-size: var(--dash-control-size);
  color: inherit;
  background: transparent;
  border: 0;
  padding: 4px 0;
  cursor: pointer;
  text-align: left;
  transition: opacity var(--dash-motion) ease-out;
}
/* G304[2]：当前展开来源标题下滑隐藏（透明保持布局，不改变正文高度与滚动位置）。 */
.osg__row.sv-hidden {
  opacity: 0;
  pointer-events: none;
}
.osg__name {
  font-weight: 600;
}
.osg__summary {
  opacity: 0.8;
}
.osg__detail {
  margin: 0 0 4px 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-size: var(--dash-control-size);
}
.osg__field {
  display: flex;
  gap: 4px;
}
.osg__field dt {
  opacity: 0.7;
}
.osg__field dd {
  margin: 0;
}
</style>
