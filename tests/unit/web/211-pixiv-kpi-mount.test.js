// 211（G-CAND-219 / F-05）：P 成果卡首次挂载时数据可能仍为 null（根节点是注释占位）。
// 挂载钩子不得把注释节点交给 ResizeObserver；数据到达后再按真实根元素测量与观察。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Vue from 'vue/dist/vue.common.js';
import { formatCount } from '../../../src/web/dashboard/format.js';
import { RESULTS_UNKNOWN } from '../../../src/web/dashboard/labels.js';
import { PIXIV_KPI_LABELS } from '../../../src/web/dashboard/pixiv-kpi-labels.js';
import { loadSfc, byTestId } from './_notification-sfc.js';

Vue.prototype.$vuetify = { theme: { dark: false } };
const tokens = JSON.parse(readFileSync(new URL('../../../src/web/shell/tokens.json', import.meta.url), 'utf8'));

function pixivCards() {
  return loadSfc('dashboard/PixivKpiCards.vue', {
    KpiCard: loadSfc('dashboard/KpiCard.vue', { formatCount, RESULTS_UNKNOWN }),
    tokens,
    PIXIV_KPI_LABELS,
  });
}

function mountVm(propsData) {
  const Ctor = Vue.extend(pixivCards());
  return new Ctor({ propsData });
}

test('211 初次挂载无 P 数据：挂载钩子不 observe 注释节点，也不抛异常', () => {
  const observed = [];
  const saved = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    constructor() { this.disconnected = false; }
    observe(el) {
      // 浏览器真实行为：注释节点（nodeType 8）不是 Element，observe 直接抛 TypeError。
      if (el == null || el.nodeType === 8) {
        throw new TypeError("Failed to execute 'observe' on 'ResizeObserver': parameter 1 is not of type 'Element'.");
      }
      observed.push(el);
    }
    disconnect() { this.disconnected = true; }
  };
  try {
    const vm = mountVm({ pixiv: null });
    vm.$refs = {};
    vm.$el = { nodeType: 8 }; // v-if=false 时挂载点即注释节点
    assert.doesNotThrow(() => vm.$options.mounted[0].call(vm));
    assert.equal(observed.length, 0, '没有真实根元素时不得交给 ResizeObserver');
    assert.equal(vm.narrow, false);
  } finally {
    globalThis.ResizeObserver = saved;
  }
});

test('211 数据到达后按真实根元素宽度测量：1264px 不窄、400px 窄；卸载断开观察', async () => {
  const observed = [];
  const saved = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    constructor() { this.disconnected = false; }
    observe(el) {
      if (el == null || el.nodeType === 8) {
        throw new TypeError("Failed to execute 'observe' on 'ResizeObserver': parameter 1 is not of type 'Element'.");
      }
      observed.push(el);
    }
    disconnect() { this.disconnected = true; }
  };
  try {
    const vm = mountVm({ pixiv: null });
    vm.$refs = {};
    vm.$el = { nodeType: 8 };
    vm.$options.mounted[0].call(vm);
    const root = { clientWidth: 1264 };
    vm.$refs = { root };

    // watch：pixiv 由 null 变为对象后于 nextTick 重新挂观察。
    vm.$options.watch.pixiv.call(vm, null);
    vm.$options.watch.pixiv.call(vm, { newPidTotal: 1, newImages: 2, completeWorks: 1, partialWorks: 0 });
    await vm.$nextTick();
    assert.equal(observed[0], root, '观察的是真实根元素，不是 $el 注释占位');
    assert.equal(vm.narrow, false, '1264px 桌面宽度不得判为窄屏');

    root.clientWidth = 400;
    vm.measure();
    assert.equal(vm.narrow, true);
    assert.equal(vm.$data.narrow, true);

    const observer = vm.observer;
    vm.$options.beforeDestroy[0].call(vm);
    assert.equal(observer.disconnected, true);
    assert.equal(vm.observer, null);
  } finally {
    globalThis.ResizeObserver = saved;
  }
});

test('211 窄屏标记进入渲染：data-narrow 与 KpiCard 的 narrow 同步', () => {
  const Ctor = Vue.extend(pixivCards());
  const vm = new Ctor({
    propsData: { pixiv: { newPidTotal: 7, newImages: 12, completeWorks: 5, partialWorks: 2 } },
  });
  vm.narrow = true;
  const tree = vm._render();
  const section = byTestId(tree, 'pixiv-kpi')[0];
  assert.equal(section.data.attrs['data-narrow'], '1');
});
