// 388—393/409/410/423：新增画师轻提示的计时唯一实现（方案 §14.2 预拆：NAT 的纯计时逻辑）。
// 语义：
//   · 每条从「界面首次实际显示」起算 5 秒（393：调用方在渲染后 add，不从事件到达时刻扣减）；
//   · 悬停暂停该条（390，余时续算，不重置）；提示区滚动暂停全部（409，含已滚出视口的条目）；
//   · 滚动结束判据＝最近一次滚动输入后 300ms 无新输入（410，拖动滚动条由调用方直接 endDrag）；
//   · 滚轮与拖动是两个独立暂停原因（410：释放滑块不得解除滚轮的 300ms 判定期，反之亦然）；
//   · 失败态不重启计时（423：失败文案维持至原剩余生命期合法消失）。
// 计时器与时钟可注入，供单测用假时钟驱动（不拿真实墙钟赌毫秒）。
export function createToastTimers({
  durationMs,
  scrollIdleMs,
  now = () => Date.now(),
  setTimer = setTimeout,
  clearTimer = clearTimeout,
}) {
  const entries = new Map();
  const activeReasons = new Set();
  let scrollTimer = null;

  function start(entry) {
    entry.startedAt = now();
    entry.timer = setTimer(() => expire(entry), entry.remaining);
  }

  function stop(entry) {
    if (entry.timer != null) {
      clearTimer(entry.timer);
      entry.timer = null;
    }
  }

  function expire(entry) {
    entry.timer = null;
    if (entry.paused.size > 0) return; // 暂停期间不得到期
    entries.delete(entry.id);
    entry.onExpire();
  }

  function add(id, onExpire) {
    if (entries.has(id)) return false;
    const entry = { id, remaining: durationMs, startedAt: null, timer: null, paused: new Set(), onExpire };
    for (const reason of activeReasons) entry.paused.add(reason);
    entries.set(id, entry);
    if (entry.paused.size === 0) start(entry);
    return true;
  }

  function pause(id, reason) {
    const entry = entries.get(id);
    if (entry == null || entry.paused.has(reason)) return;
    if (entry.paused.size === 0) {
      entry.remaining = Math.max(0, entry.remaining - (now() - entry.startedAt));
      stop(entry);
    }
    entry.paused.add(reason);
  }

  function resume(id, reason) {
    const entry = entries.get(id);
    if (entry == null || !entry.paused.has(reason)) return;
    entry.paused.delete(reason);
    if (entry.paused.size === 0) start(entry);
  }

  function pauseAll(reason) {
    activeReasons.add(reason);
    for (const id of [...entries.keys()]) pause(id, reason);
  }

  function resumeAll(reason) {
    activeReasons.delete(reason);
    for (const id of [...entries.keys()]) resume(id, reason);
  }

  function remove(id) {
    const entry = entries.get(id);
    if (entry == null) return;
    stop(entry);
    entries.delete(id);
  }

  // 409/410：提示区滚轮滚动开始＝暂停全部；连续输入重置 300ms 结束判据。
  function beginScroll() {
    pauseAll('scroll');
    if (scrollTimer != null) clearTimer(scrollTimer);
    scrollTimer = setTimer(() => endScroll(), scrollIdleMs);
  }

  function endScroll() {
    if (scrollTimer != null) {
      clearTimer(scrollTimer);
      scrollTimer = null;
    }
    resumeAll('scroll');
  }

  // 410：拖动滑块自按下暂停到释放，不附加 300ms 防抖。
  function beginDrag() {
    pauseAll('drag');
  }

  function endDrag() {
    resumeAll('drag');
  }

  function clear() {
    for (const id of [...entries.keys()]) remove(id);
    if (scrollTimer != null) {
      clearTimer(scrollTimer);
      scrollTimer = null;
    }
    activeReasons.clear();
  }

  return {
    add,
    pause,
    resume,
    remove,
    beginScroll,
    beginDrag,
    endDrag,
    clear,
    has: (id) => entries.has(id),
    remaining: (id) => (entries.has(id) ? entries.get(id).remaining : null),
  };
}
