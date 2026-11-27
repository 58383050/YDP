// B04 M5 新增画师提示计时单测（389/390/393/409/410/423；方案 §14.2 预拆的纯计时逻辑）。
// 用假时钟＋假定时器驱动，不拿真实墙钟赌毫秒。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createToastTimers } from '../../../src/web/dashboard/toast/useToastTimers.js';

function fakeClock() {
  let now = 0;
  let seq = 0;
  const timers = new Map();
  return {
    now: () => now,
    setTimer: (fn, ms) => {
      seq += 1;
      timers.set(seq, { fn, at: now + ms });
      return seq;
    },
    clearTimer: (id) => timers.delete(id),
    advance(ms) {
      const target = now + ms;
      for (;;) {
        const due = [...timers.entries()].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at);
        if (due.length === 0) break;
        const [id, timer] = due[0];
        timers.delete(id);
        now = timer.at;
        timer.fn();
      }
      now = target;
    },
  };
}

function makeTimers() {
  const clock = fakeClock();
  const expired = [];
  const timers = createToastTimers({
    durationMs: 5000,
    scrollIdleMs: 300,
    now: clock.now,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
  });
  return { clock, timers, expired };
}

test('389 每条提示 5 秒后自动消失（非 10 秒、不需手动关闭）', () => {
  const { clock, timers, expired } = makeTimers();
  timers.add(1, () => expired.push(1));
  clock.advance(4999);
  assert.deepEqual(expired, [], '未到 5 秒不消失');
  clock.advance(1);
  assert.deepEqual(expired, [1], '到 5 秒自动消失');
});

test('390 悬停暂停该条、移开从剩余时间续算（余 2 秒→再 2 秒）；不冻结其他条', () => {
  const { clock, timers, expired } = makeTimers();
  timers.add(1, () => expired.push(1));
  timers.add(2, () => expired.push(2));
  clock.advance(3000);
  timers.pause(1, 'hover');
  clock.advance(10000);
  assert.deepEqual(expired, [2], '悬停条暂停，其他条照常到期');
  timers.resume(1, 'hover');
  clock.advance(1999);
  assert.deepEqual(expired, [2], '恢复后按剩余 2 秒续算，不重获完整 5 秒');
  clock.advance(1);
  assert.deepEqual(expired, [2, 1]);
});

test('393 倒计时从界面显示（add 调用）起算，不从后台事件时刻扣减', () => {
  const { clock, timers, expired } = makeTimers();
  clock.advance(30000); // 后台事件早已发生
  timers.add(1, () => expired.push(1)); // 首次实际显示
  clock.advance(4999);
  assert.deepEqual(expired, []);
  clock.advance(1);
  assert.deepEqual(expired, [1]);
});

test('409 提示区滚动期间全部提示暂停（含不可见条目）', () => {
  const { clock, timers, expired } = makeTimers();
  timers.add(1, () => expired.push(1));
  timers.add(2, () => expired.push(2));
  clock.advance(1000);
  // 连续滚动 4 秒（每次输入都重置 300ms 结束判据）。
  for (let i = 0; i < 20; i += 1) {
    timers.beginScroll();
    clock.advance(200);
  }
  assert.deepEqual(expired, [], '滚动期间全部冻结');
  clock.advance(100); // 最后一次滚动输入（4800）后 300ms＝5100，解除暂停
  assert.deepEqual(expired, [], '解除暂停当刻仍未到期');
  clock.advance(3999); // 各自剩余 4 秒（不是重获 5 秒）
  assert.deepEqual(expired, [], '恢复后按各自剩余 4 秒续算');
  clock.advance(1);
  assert.deepEqual(expired, [1, 2]);
});

test('410 滚动输入连续 300ms 无新输入才认定结束；再滚则续冻结并重算', () => {
  const { clock, timers, expired } = makeTimers();
  timers.add(1, () => expired.push(1));
  clock.advance(1000);
  timers.beginScroll();
  clock.advance(200);
  timers.beginScroll(); // 200ms 后又滚：重算 300ms
  clock.advance(299);
  assert.deepEqual(expired, []);
  clock.advance(1); // 300ms 无新输入 → 解除暂停
  clock.advance(3999);
  assert.deepEqual(expired, []);
  clock.advance(1);
  assert.deepEqual(expired, [1]);
});

test('410 释放滑块只解除拖动暂停，不提前解除滚轮的 300ms 判定期', () => {
  const { clock, timers, expired } = makeTimers();
  timers.add(1, () => expired.push(1));
  clock.advance(1000); // 余 4000
  timers.beginScroll(); // 滚轮输入
  timers.beginDrag(); // 同时按住滑块
  clock.advance(100);
  timers.endDrag(); // 释放滑块：滚轮判定期尚未满
  clock.advance(200); // 1300＝滚轮判定期满
  assert.deepEqual(expired, [], '两个暂停原因互不解除');
  clock.advance(3999);
  assert.deepEqual(expired, [], '解除后按各自剩余 4 秒续算');
  clock.advance(1);
  assert.deepEqual(expired, [1]);
});

test('410 暂停后按剩余时间续算，不重新计满 5 秒（失败态复用同一计时器）', () => {
  const { clock, timers, expired } = makeTimers();
  timers.add(1, () => expired.push(1));
  clock.advance(2000);
  timers.pause(1, 'hover');
  assert.equal(timers.remaining(1), 3000, '暂停时保留真实剩余量（失败态不额外重置）');
  timers.resume(1, 'hover');
  clock.advance(2999);
  assert.deepEqual(expired, []);
  clock.advance(1);
  assert.deepEqual(expired, [1], '失败文案不延长也不缩短原 5 秒生命期');
});
