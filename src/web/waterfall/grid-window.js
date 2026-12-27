import { columnWidth, cardSpan, placeColumns, placeJustified } from './layout-model.js';

// 每列的上下沿均单调。横排共享一个有序序列，竖排逐列二分，长图不会被较短的邻列遮掉。
// @state-holder 同一宽度和布局的几何索引。追加竖排只续算各列末端，横排仅重算未铺满的末行。
export function gridWindow({ width, columns, base, gap, placeholder }) {
  const colWidth = columnWidth(width, columns, gap);
  const boxes = [];
  const lanes = Array.from({ length: base ? 1 : columns }, () => []);
  let height = 0;

  function append(items) {
    if (boxes.length === items.length) return height;
    if (base && boxes.length) {
      height = boxes.at(-1).top;
      while (boxes.at(-1)?.top === height) boxes.pop();
      lanes[0].length = boxes.length;
    }
    const start = boxes.length;
    const tail = items.slice(start);
    const added = base
      ? placeJustified(tail.map(card => card.resolution), width, base, gap, placeholder)
      : placeColumns(tail.map(card => cardSpan(card.resolution, colWidth, gap, placeholder)),
        columns, lanes.map(lane => boxes[lane.at(-1)]?.bottom ?? 0));
    const origin = height;
    for (const box of added) {
      if (base) {
        box.top += origin;
        box.bottom += origin;
      } else {
        box.left = box.column * (colWidth + gap);
        box.width = colWidth;
        box.height = box.bottom - box.top - gap;
      }
      lanes[box.column ?? 0].push(boxes.length);
      boxes.push(box);
      height = Math.max(height, box.bottom);
    }
    return height;
  }

  function intersect(min, max) {
    const result = [];
    for (const lane of lanes) {
      let lo = 0;
      let hi = lane.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (boxes[lane[mid]].bottom <= min) lo = mid + 1;
        else hi = mid;
      }
      for (let i = lo; i < lane.length && boxes[lane[i]].top < max; i++) result.push(lane[i]);
    }
    return result.sort((a, b) => a - b);
  }
  return { boxes, append, intersect };
}
