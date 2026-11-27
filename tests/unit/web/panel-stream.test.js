// B05 M3 面板变更 SSE 唯一持有者单测（seq 109）：单一实例、处理器幂等登记、
// close 后按登记表重放、重复 close 安全。
import test from 'node:test';
import assert from 'node:assert/strict';

const realEventSource = globalThis.EventSource;
let constructed = 0;

class FakeEventSource {
  constructor(url) {
    constructed += 1;
    this.url = url;
    this.listeners = new Map();
    this.closed = false;
  }
  addEventListener(type, handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(handler);
  }
  close() {
    this.closed = true;
  }
  emit(type) {
    for (const handler of this.listeners.get(type) ?? []) handler();
  }
}

globalThis.EventSource = FakeEventSource;
const { stream, close } = await import('../../../src/web/shell/panel-stream.js');

test.after(() => {
  globalThis.EventSource = realEventSource;
});

test('109 连续两次 stream() 只构造 1 个 EventSource（构造计数=1），handler 按事件名幂等登记', () => {
  let hits = 0;
  const handlers = {
    'panel-changed': () => {
      hits += 1;
    },
    'review-changed': () => {},
    'crawl-changed': () => {},
  };
  const first = stream(handlers);
  const second = stream(handlers);
  assert.equal(constructed, 1);
  assert.equal(first, second, '返回同一实例，不新建第二个');
  first.emit('panel-changed');
  assert.equal(hits, 1, '同一处理器只登记一次（重复登记不叠加）');
});

test('109 close() 后浏览器不再持有实例；再次 stream() 按登记表重放监听（失败重开可用）', () => {
  const first = stream();
  close();
  assert.equal(first.closed, true);
  close(); // 重复调用安全

  let hits = 0;
  stream({
    'panel-changed': () => {
      hits += 1;
    },
  });
  const second = stream();
  assert.equal(constructed, 2, 'close 后重开＝新实例');
  assert.equal(second.closed, false);
  second.emit('panel-changed');
  assert.equal(hits, 1, '三个监听按登记表重放：panel-changed 处理器仍生效');
  close();
});
