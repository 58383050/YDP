// v-scroll-visibility 指令语义（275/286/287/290 的唯一实现）：方向按容器分别判定、
// 挂接基线、取值函数变空后的解绑与回显。真实 DOM 由 e2e 覆盖（task-scroll*.spec.js）；
// 本用例只固定与 DOM 无关的判定语义，不替代浏览器路径。
import test from 'node:test';
import assert from 'node:assert/strict';
import { scrollVisibility } from '../../../src/web/shell/scroll-visibility.js';

// rAF 队列：指令以 requestAnimationFrame 节流，测试里显式 flush 得到确定时序。
const frameQueue = [];
globalThis.requestAnimationFrame = (cb) => { frameQueue.push(cb); return frameQueue.length; };
globalThis.cancelAnimationFrame = () => {};
const flush = () => { while (frameQueue.length > 0) frameQueue.shift()(); };

function makeContainer(initialTop = 0) {
  const listeners = new Set();
  return {
    scrollTop: initialTop,
    addEventListener: (type, cb) => { if (type === 'scroll') listeners.add(cb); },
    removeEventListener: (type, cb) => { if (type === 'scroll') listeners.delete(cb); },
    fire() { for (const cb of listeners) cb(); },
    listenerCount: () => listeners.size,
  };
}

function makeEl() {
  const cls = new Set();
  return {
    classList: {
      add: (c) => cls.add(c),
      remove: (c) => cls.delete(c),
      contains: (c) => cls.has(c),
    },
  };
}

// 一次真实滚动＝容器位置变化 + 事件 + 一帧回调。
function scrollTo(container, top) {
  container.scrollTop = top;
  container.fire();
  flush();
}

// 指令把基线采集推迟到本次 DOM 更新结束之后（微任务）；用例在挂接后先清任务队列，
// 模拟「patch 已结束」，与浏览器时序一致（不这样做会把基线读到挂接当帧的位置）。
const afterUpdate = () => new Promise((resolve) => setTimeout(resolve, 0));

const HIDDEN = 'sv-hidden';

test('E03 首次移动与挂接基线比较：上滑显示、下滑隐藏、回顶可见', async () => {
  const el = makeEl();
  const box = makeContainer(240); // 挂接时容器已滚动到 240
  scrollVisibility.inserted(el, { value: () => box });
  await afterUpdate(); // DOM 更新结束：基线＝240

  scrollTo(box, 200); // 上滑
  assert.equal(el.classList.contains(HIDDEN), false, '首次上滑必须显示（不得按首次采样判下滑）');

  scrollTo(box, 300); // 下滑
  assert.equal(el.classList.contains(HIDDEN), true, '下滑必须隐藏');

  scrollTo(box, 250); // 上滑
  assert.equal(el.classList.contains(HIDDEN), false, '上滑立即重现');

  scrollTo(box, 0); // 回顶
  assert.equal(el.classList.contains(HIDDEN), false, '页顶正常可见');
});

test('E03 基线采于 DOM 更新结束后：patch 中途的瞬时钳位不进基线', async () => {
  const el = makeEl();
  const box = makeContainer(0);
  let target = null;
  scrollVisibility.inserted(el, { value: () => target });
  await afterUpdate();

  target = box;
  box.scrollTop = 50; // patch 中途：内容高度骤减，scrollTop 被浏览器瞬时钳到 50
  scrollVisibility.componentUpdated(el); // attach 就发生在这一刻
  box.scrollTop = 300; // patch 完成：用户位置仍是 300
  await afterUpdate(); // 本次 DOM 更新结束，基线在此刻采＝300

  scrollTo(box, 240); // 第一次真实上滑
  assert.equal(el.classList.contains(HIDDEN), false, '钳位值 50 不得成为基线（否则 240 > 50 被判下滑）');
});

test('E10 跨容器：方向按各自容器采样，不跨栏比较绝对位置', async () => {
  const el = makeEl();
  const hub = makeContainer(0);
  const left = makeContainer(0);
  const right = makeContainer(0);
  scrollVisibility.inserted(el, { value: () => hub });
  await afterUpdate();

  hub.scrollSource = left;
  scrollTo(hub, 240); // 左栏下滑到 240
  assert.equal(el.classList.contains(HIDDEN), true, '左栏下滑：隐藏');

  // 左栏停在 240，右栏 0→200：右栏自身是下滑，不得因 200 < 240 判成上滑。
  hub.scrollSource = right;
  scrollTo(hub, 200);
  assert.equal(el.classList.contains(HIDDEN), true, '右栏自身下滑：仍隐藏');

  scrollTo(hub, 100);
  assert.equal(el.classList.contains(HIDDEN), false, '右栏上滑：显示');
});

test('E04 取值函数变空：解除旧监听并清除隐藏态', async () => {
  const el = makeEl();
  const box = makeContainer(0);
  let target = box;
  scrollVisibility.inserted(el, { value: () => target });
  await afterUpdate();

  scrollTo(box, 120);
  assert.equal(el.classList.contains(HIDDEN), true, '下滑先隐藏');
  assert.equal(box.listenerCount(), 1);

  target = null; // 来源折叠/切换到新来源
  scrollVisibility.componentUpdated(el);
  assert.equal(el.classList.contains(HIDDEN), false, '取值函数变空必须回到可见');
  assert.equal(box.listenerCount(), 0, '旧监听必须解除，不留半隐藏态');

  scrollTo(box, 200);
  assert.equal(el.classList.contains(HIDDEN), false, '解除后旧容器滚动不再影响该元素');
});

test('unbind 解除监听', () => {
  const el = makeEl();
  const box = makeContainer(0);
  scrollVisibility.inserted(el, { value: () => box });
  assert.equal(box.listenerCount(), 1);
  scrollVisibility.unbind(el);
  assert.equal(box.listenerCount(), 0);
});
