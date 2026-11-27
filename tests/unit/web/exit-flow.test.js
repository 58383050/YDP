// B05 M3 退出流程单测（seq 109/994）：先退订 SSE 再 POST；成功/失败分支；失败重开推送；防重入。
import test from 'node:test';
import assert from 'node:assert/strict';

const realEventSource = globalThis.EventSource;
const realFetch = globalThis.fetch;

class FakeEventSource {
  constructor() {
    this.closed = false;
    this.listeners = new Map();
  }
  addEventListener(type, handler) {
    this.listeners.set(type, handler);
  }
  close() {
    this.closed = true;
  }
}
globalThis.EventSource = FakeEventSource;

const { stream } = await import('../../../src/web/shell/panel-stream.js');
const { confirmExit, requestExit, cancelExit, getExitState } = await import('../../../src/web/shell/exit-flow.js');

test.after(() => {
  globalThis.EventSource = realEventSource;
  globalThis.fetch = realFetch;
});

test('109 确认退出：POST 前先关 EventSource；收到 {ok:true} 才进入已退出态', async (t) => {
  const source = stream({ 'panel-changed': () => {} });
  let closedWhenFetched = null;
  globalThis.fetch = async (url, options) => {
    closedWhenFetched = source.closed;
    assert.equal(url, '/api/exit');
    assert.equal(options.method, 'POST');
    return { ok: true, json: async () => ({ ok: true }) };
  };
  requestExit();
  assert.equal(getExitState().confirmOpen, true, '一次点击只开确认框');
  const result = await confirmExit();
  assert.deepEqual(result, { ok: true });
  assert.equal(closedWhenFetched, true, 'SSE 必须在 POST 前退订（防排空窗口内自动重连）');
  assert.equal(getExitState().phase, 'exited');
  assert.equal(getExitState().confirmOpen, false);
  cancelExit();
});

test('109 失败如实回传且不判成功：重开推送（按登记表重放）、界面可继续操作', async (t) => {
  let constructed = 0;
  class CountingSource extends FakeEventSource {
    constructor() {
      super();
      constructed += 1;
    }
  }
  globalThis.EventSource = CountingSource;
  stream({ 'panel-changed': () => {} }); // 新实例（构造 1）
  globalThis.fetch = async () => ({ ok: false, json: async () => ({ ok: false, error: 'requests_not_drained' }) });
  const result = await confirmExit();
  assert.deepEqual(result, { ok: false, error: 'requests_not_drained' });
  assert.equal(getExitState().phase, 'failed');
  assert.equal(getExitState().error, 'requests_not_drained');
  assert.equal(constructed, 2, '失败分支 stream() 重开唯一实例，推送恢复生效');
  cancelExit();
  assert.equal(getExitState().phase, 'idle');
});

test('109 防重入：在途时第二次确认直接回 exit_in_progress，不重复清理/发请求', async () => {
  let requests = 0;
  let release;
  globalThis.fetch = async () => {
    requests += 1;
    await new Promise((resolve) => {
      release = resolve;
    });
    return { ok: true, json: async () => ({ ok: true }) };
  };
  stream({ 'panel-changed': () => {} });
  const first = confirmExit();
  const second = await confirmExit();
  assert.deepEqual(second, { ok: false, error: 'exit_in_progress' });
  assert.equal(requests, 1);
  release();
  await first;
  cancelExit();
});
