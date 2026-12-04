// 滚动显隐共用指令（§3.1 shell/scroll-visibility.js：四个独立作用域单一实现——M3 页签
// 显隐 seq 275 首个消费方；M4 任务页左栏搜索显隐 seq 286 等后续只复用本指令，不新建第二套）。
// 行为（275 用户自定义）：监听指定滚动容器——容器向下滚动时隐藏指令元素，一向上滚动立即
// 重新显示，容器在页顶（scrollTop<=0）时正常可见；不引入固定延迟/滚动阈值。
// 方向判定沿原件 throttleScroll 口径：以 scrollTop 前后比较 + requestAnimationFrame 节流
//（seq 275(3)：原顶栏同类机制为参照体验，本指令是 S04 内页签的实现载体）。
// 隐藏态 class＝sv-hidden（scroll visibility hidden；消费方以同一 class 承载隐藏样式）。
// 用法：v-scroll-visibility="() => this.$refs.scrollBody"（值＝返回滚动容器的取值函数，
// 每次滚动事件求值，避免挂载时序耦合）。
const BOUND = new WeakMap();
const HIDDEN_CLASS = 'sv-hidden';

function bind(el, bindingValue) {
  // 取值函数＝滚动容器；可选 shape { getContainer, shouldHold, onToggle }（B05 M3 顶栏：
  // 聚焦/点击期间不收起、显隐反转通知 store）。函数形态保持既有调用方不变。
  const getContainer = typeof bindingValue === 'function' ? bindingValue : bindingValue.getContainer;
  const shouldHold = typeof bindingValue === 'function' ? null : bindingValue.shouldHold ?? null;
  const onToggle = typeof bindingValue === 'function' ? null : bindingValue.onToggle ?? null;
  // E10：方向采样按容器分别保存——内页可有多栏各自滚动，容器会交替成为事件源；用一个
  // lastTop 跨容器比较绝对位置，会把「另一栏向下滚」误判成向上。键＝容器身份；聚合 hub
  // 用 scrollSource 给出真实容器（普通元素即以自身为键）。
  const state = { el, getContainer, shouldHold, onToggle, container: null, tops: new Map(), raf: null };
  state.onScroll = () => {
    if (state.raf != null) return;
    state.raf = requestAnimationFrame(() => {
      state.raf = null;
      const container = state.getContainer();
      if (container == null) return;
      const key = container.scrollSource ?? container;
      const top = container.scrollTop;
      const prev = state.tops.get(key);
      state.tops.set(key, top);
      if (top <= 0) setHidden(state, false);
      else if (prev == null || top > prev) setHidden(state, !(state.shouldHold && state.shouldHold()));
      else if (top < prev) setHidden(state, false); // 上行：立即重现
    });
  };
  attach(state);
  BOUND.set(el, state);
}

// 显隐唯一写点：只在真实反转时通知调用方（同界面普通渲染不重置横向位置，seq 462）。
function setHidden(state, hidden) {
  const before = state.el.classList.contains(HIDDEN_CLASS);
  if (hidden) state.el.classList.add(HIDDEN_CLASS);
  else state.el.classList.remove(HIDDEN_CLASS);
  if (before !== hidden && state.onToggle) state.onToggle(hidden);
}

function attach(state) {
  const container = state.getContainer();
  if (container == null) {
    // E04：取值函数变空（来源折叠／切换到新来源）→ 解除旧监听并清除隐藏态，回到可见；
    // 不留「先隐藏、等下次滚动」的半状态，旧标题仍可作为折叠入口点击。
    detach(state);
    setHidden(state, false);
    return;
  }
  if (container !== state.container) {
    detach(state);
    container.addEventListener('scroll', state.onScroll, { passive: true });
    state.container = container;
    // E03：基线不能在 attach 当帧采——本帧正处在 DOM patch 中，展开/切换来源会让容器内容
    // 高度变化、scrollTop 被瞬时钳位，采到的是钳位值而非用户位置，用户第一次上滑就会被判成
    // 下滑。改到本次 DOM 更新结束后采（微任务晚于整轮 patch 刷新）；采前校验容器没被换掉或
    // 已 detach，否则放弃，不写脏基线。
    queueMicrotask(() => {
      if (state.container !== container) return;
      state.tops.set(container.scrollSource ?? container, container.scrollTop);
    });
  }
}

function detach(state) {
  if (state.container != null) state.container.removeEventListener('scroll', state.onScroll);
  state.container = null;
}

export const scrollVisibility = {
  inserted(el, binding) {
    bind(el, binding.value);
  },
  componentUpdated(el) {
    // 容器可能随重渲染替换：换挂监听（同一容器不重复累加）。
    const state = BOUND.get(el);
    if (state == null) return;
    attach(state);
  },
  unbind(el) {
    const state = BOUND.get(el);
    if (state == null) return;
    detach(state);
    if (state.raf != null) cancelAnimationFrame(state.raf);
    BOUND.delete(el);
  },
};
