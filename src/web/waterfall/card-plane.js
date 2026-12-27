import { createDomWindow } from '../shell/dom-window.js';
import { cardInstanceKey } from './card-identity.js';

function attach(leaf) {
  const node = document.createElement('div');
  node.className = 'wf-grid__item';
  node.append(leaf);
  return node;
}

function position(node, card, box, base) {
  const { workId, pageKey, resolution, clusterId } = card;
  node.dataset.workId = workId;
  node.dataset.pageKey = pageKey ?? 'single';
  node.dataset.resolution = resolution ?? '';
  node.dataset.testid = 'waterfall-item-' + workId;
  if (clusterId == null) delete node.dataset.cluster;
  else node.dataset.cluster = 'true';
  const { left, width, height, top } = box;
  const size = base
    ? `--jstf-width-ratio:${Math.floor(width * 64) / 64 / base};--jstf-height-ratio:${height / base}`
    : `width:${width}px;height:${height}px`;
  node.style.cssText = `left:${left}px;top:${top}px;${size}`;
}

// 列表不生成 VNode。插槽仅负责单张卡片，沿用已有封面、动作条与销毁协议。
export default {
  name: 'CardPlane',
  render(h) {
    return h('div');
  },
  mounted() {
    this.draw = createDomWindow(this, this.$el, (_, entry) => this.$scopedSlots.default(entry)[0], { attach });
  },
  methods: {
    show(items, boxes, indices, visible, base) {
      this.draw(indices.map((index, i) => {
        const card = items[index];
        return {
          key: cardInstanceKey(card),
          value: { card, inViewport: visible[i] },
          geometry: boxes[index],
          place: node => position(node, card, boxes[index], base),
        };
      }));
    },
  },
  beforeDestroy() {
    this.draw([]);
  },
};
