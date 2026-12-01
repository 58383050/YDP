import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cancelExit, confirmExit, getExitState, requestExit } from '../../../src/web/shell/exit-flow.js';
import { close, stream } from '../../../src/web/shell/panel-stream.js';

test('1105 只有确认后才发退出请求；成功后前端推送会话关闭且不自行重连', async (t) => {
  const sessions = [];
  const original = globalThis.EventSource;
  globalThis.EventSource = class {
    constructor() { this.closed = false; sessions.push(this); }
    addEventListener() {}
    close() { this.closed = true; }
  };
  t.after(() => {
    close();
    globalThis.EventSource = original;
  });
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([url, options?.method]);
    return Response.json({ ok: true });
  });
  stream({});

  requestExit();
  assert.equal(getExitState().confirmOpen, true);
  cancelExit();
  assert.equal(getExitState().confirmOpen, false);
  assert.deepEqual(calls, []);
  assert.equal(sessions[0].closed, false);

  requestExit();
  assert.deepEqual(await confirmExit(), { ok: true });
  assert.deepEqual(calls, [['/api/exit', 'POST']]);
  assert.equal(getExitState().phase, 'exited');
  assert.deepEqual(sessions.map(({ closed }) => closed), [true]);
});
