import { createDomWindow } from '../shell/dom-window.js';

// 树状数组存实测高度相对首行估计的差值。单行换行、展开和像素定位均为 O(log n)。
function heightIndex(length, estimate) {
  const deltas = new Float64Array(length + 1);
  function add(index, delta) {
    for (let i = index + 1; i <= length; i += i & -i) deltas[i] += delta;
  }
  function offset(index) {
    let y = index * estimate;
    for (let i = index; i > 0; i -= i & -i) y += deltas[i];
    return y;
  }
  function at(y) {
    let index = 0;
    for (let step = 2 ** Math.floor(Math.log2(length)); step; step >>= 1) {
      const next = index + step;
      if (next > length) continue;
      const size = step * estimate + deltas[next];
      if (size <= y) {
        index = next;
        y -= size;
      }
    }
    return Math.min(index, length - 1);
  }
  return { add, offset, at };
}

// @state-holder 列表实例持有当前结果的几何，关闭即释放。勾选、连选锚点仍由 PanelList 管理。
export function createRowWindow(parent, scroller, root, render, measure) {
  let rows;
  let width;
  let estimate;
  let heights;
  const sizes = new Map();
  const indexOf = new Map();
  const keyOf = new WeakMap();
  let frame;
  let range;
  function requestMeasure() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  }
  const resize = new ResizeObserver(onResize);
  resize.observe(scroller);
  const draw = createDomWindow(parent, root, render, {
    attach(node) {
      resize.observe(node);
      return node;
    },
    detach: node => resize.unobserve(node),
  });

  function record(index, top) {
    const entry = rows[index];
    return {
      key: entry.rowKey, value: { entry }, geometry: top,
      place(node) {
        keyOf.set(node, entry.rowKey);
        node.style.top = top + 'px';
      },
    };
  }

  function reset(entries) {
    range = null;
    rows = entries;
    indexOf.clear();
    rows.forEach((entry, index) => indexOf.set(entry.rowKey, index));
    if (width !== scroller.clientWidth || !rows.length) {
      width = scroller.clientWidth;
      sizes.clear();
      if (!rows.length) estimate = null;
      else for (const node of root.children) {
        sizes.set(keyOf.get(node), node.getBoundingClientRect().height);
      }
    }
    if (!rows.length) {
      draw([]);
      root.style.height = '0px';
      return;
    }
    if (!estimate) {
      draw([record(0, 0)]);
      estimate = root.firstElementChild.getBoundingClientRect().height;
    }
    heights = heightIndex(rows.length, estimate);
    for (const [key, height] of sizes) {
      if (indexOf.has(key)) heights.add(indexOf.get(key), height - estimate);
      else sizes.delete(key);
    }
    root.style.height = heights.offset(rows.length) + 'px';
  }

  function onResize(changes) {
    if (!rows.length || width !== scroller.clientWidth) return requestMeasure();
    const top = scroller.scrollTop;
    const first = heights.at(top - root.offsetTop);
    const before = heights.offset(first);
    const atEnd = top > 0 && top + scroller.clientHeight >= scroller.scrollHeight - 1;
    let changed = false;
    for (const { target, borderBoxSize } of changes) {
      if (target === scroller) continue;
      const key = keyOf.get(target);
      if (!indexOf.has(key)) continue;
      const height = borderBoxSize[0].blockSize;
      const delta = height - (sizes.get(key) ?? estimate);
      if (!delta) continue;
      heights.add(indexOf.get(key), delta);
      sizes.set(key, height);
      changed = true;
    }
    if (changed) {
      range = null;
      root.style.height = heights.offset(rows.length) + 'px';
      scroller.scrollTop = atEnd ? scroller.scrollHeight : top + heights.offset(first) - before;
    }
    if (changed || changes.some(change => change.target === scroller)) requestMeasure();
  }

  function show(entries) {
    if (rows !== entries || width !== scroller.clientWidth) reset(entries);
    if (!rows.length) return '';
    const top = scroller.scrollTop - root.offsetTop;
    const height = scroller.clientHeight;
    const start = heights.at(top - height);
    const end = heights.at(top + 2 * height);
    const first = rows[heights.at(top + 1)].name;
    if (range?.start === start && range.end === end) return first;
    range = { start, end };
    const records = [];
    for (let i = start; i <= end; i++) records.push(record(i, heights.offset(i)));
    // 焦点在屏外时仍可用键盘操作，保留当前焦点行直到焦点转移。
    const focused = root.querySelector(':scope > :focus-within');
    const index = indexOf.get(keyOf.get(focused));
    if (index < start) records.unshift(record(index, heights.offset(index)));
    if (index > end) records.push(record(index, heights.offset(index)));
    draw(records);
    return first;
  }

  return {
    show,
    offsetOf(artistId) {
      const index = rows.findIndex(row => row.artistId === artistId);
      return index < 0 ? null : root.offsetTop + heights.offset(index);
    },
    dispose() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      draw([]);
    },
  };
}
