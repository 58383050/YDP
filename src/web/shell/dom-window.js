import Vue, { shallowReactive } from 'vue';

// @state-holder 每个滚动容器独占挂载表。列表和位置由 DOM 直接管理，
// 叶控件仍使用原组件的事件、主题、请求和销毁协议。只在输入换代时通知对应叶子。
export function createDomWindow(parent, root, renderLeaf, { attach, detach } = {}) {
  const mounted = new Map();

  function mount(record) {
    const input = shallowReactive(record.value);
    const leaf = new Vue({
      parent,
      render: h => renderLeaf(h, input),
    }).$mount();
    const node = attach ? attach(leaf.$el) : leaf.$el;
    return { node, input, leaf };
  }

  return function draw(records) {
    const keep = new Set(records.map(record => record.key));
    for (const [key, item] of mounted) {
      if (keep.has(key)) continue;
      detach?.(item.node);
      item.leaf.$destroy();
      item.node.remove();
      mounted.delete(key);
    }
    let cursor = root.firstElementChild;
    for (const record of records) {
      let item = mounted.get(record.key);
      if (!item) {
        item = mount(record);
        mounted.set(record.key, item);
      }
      const { node } = item;
      const changed = Object.keys(record.value).some(key => item.input[key] !== record.value[key]);
      if (changed) Object.assign(item.input, record.value);
      if (changed || item.geometry !== record.geometry) {
        record.place(node);
        item.geometry = record.geometry;
      }
      if (cursor !== node) root.insertBefore(node, cursor);
      cursor = node.nextElementSibling;
    }
  };
}
