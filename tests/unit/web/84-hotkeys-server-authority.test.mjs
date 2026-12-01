// seq 84（R4-01）：键位改动能否保存只由服务端按当前已存表判定；客户端生效表可能偏旧，
// 不得据它提前拒绝。
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_BINDINGS, getBindings, saveBindings } from '../../../src/web/shell/hotkeys.js';

function stubFetch(t, handler) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = handler;
  t.after(() => {
    globalThis.fetch = realFetch;
  });
}

test('84 按本地旧表看似重键的改动照样提交，服务端接受即生效', async (t) => {
  const merged = { ...DEFAULT_BINDINGS, 'preview.next': 'N', 'preview.close': 'ArrowRight' };
  const sent = [];
  stubFetch(t, async (url, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ value: JSON.stringify(merged) }) };
  });
  assert.equal(getBindings()['preview.next'], 'ArrowRight');
  assert.deepEqual(await saveBindings({ 'preview.close': 'ArrowRight' }), { ok: true });
  assert.deepEqual(sent, [{ changes: { 'preview.close': 'ArrowRight' } }]);
  assert.deepEqual(getBindings(), merged);
});
