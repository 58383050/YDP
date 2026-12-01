// B05 M3 快捷键单测（seq 85/1001）：默认表、作用域解析、载入/保存写点、冲突拒绝、重启恢复。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BINDINGS,
  FIXED_MOUSE_BINDINGS,
  initBindings,
  getBindings,
  resolveKey,
  saveBindings,
} from '../../../src/web/shell/hotkeys.js';

const realFetch = globalThis.fetch;

function stubFetch(t, handler) {
  globalThis.fetch = handler;
  t.after(() => {
    globalThis.fetch = realFetch;
  });
}

const key = (k, extra = {}) => ({ key: k, ctrlKey: false, altKey: false, shiftKey: false, isComposing: false, ...extra });

test('85 默认键位含侧栏 Ctrl+A、页码 ↑/↓/←/→/Ctrl+A/Enter、预览项仅登记；鼠标语义固定不参与改键', () => {
  assert.equal(DEFAULT_BINDINGS['list.selectAll'], 'Ctrl+A');
  assert.equal(DEFAULT_BINDINGS['pageInput.prev'], 'ArrowUp');
  assert.equal(DEFAULT_BINDINGS['pageInput.next'], 'ArrowDown');
  assert.equal(DEFAULT_BINDINGS['pageInput.caretLeft'], 'ArrowLeft');
  assert.equal(DEFAULT_BINDINGS['pageInput.caretRight'], 'ArrowRight');
  assert.equal(DEFAULT_BINDINGS['pageInput.selectText'], 'Ctrl+A');
  assert.equal(DEFAULT_BINDINGS['pageInput.submit'], 'Enter');
  assert.equal(DEFAULT_BINDINGS['preview.prev'], 'ArrowLeft'); // M4 预览面已接
  assert.equal(DEFAULT_BINDINGS['preview.next'], 'ArrowRight');
  assert.equal(DEFAULT_BINDINGS['preview.close'], 'Escape');
  assert.deepEqual(FIXED_MOUSE_BINDINGS, { range: 'Shift+Click', toggle: 'Ctrl+Click' });
  assert.equal(Object.isFrozen(DEFAULT_BINDINGS), true);
});

test('85 作用域解析：list 只认 Ctrl+A；pageInput 的 ↑/↓/←/→/Enter 各归其位；preview 由默认表前缀推导（M4 生效）', () => {
  assert.deepEqual(resolveKey('list', key('a', { ctrlKey: true })), { action: 'list.selectAll', handled: true });
  assert.equal(resolveKey('list', key('ArrowUp')).handled, false, '瀑布流/侧栏不含方向键分支');
  assert.equal(resolveKey('pageInput', key('ArrowUp')).action, 'pageInput.prev');
  assert.equal(resolveKey('pageInput', key('ArrowDown')).action, 'pageInput.next');
  assert.equal(resolveKey('pageInput', key('ArrowLeft')).action, 'pageInput.caretLeft');
  assert.equal(resolveKey('pageInput', key('ArrowRight')).action, 'pageInput.caretRight');
  assert.equal(resolveKey('pageInput', key('a', { ctrlKey: true })).action, 'pageInput.selectText');
  assert.equal(resolveKey('pageInput', key('Enter')).action, 'pageInput.submit');
  assert.deepEqual(resolveKey('preview', key('ArrowLeft')), { action: 'preview.prev', handled: true });
  assert.deepEqual(resolveKey('preview', key('ArrowRight')), { action: 'preview.next', handled: true });
  assert.deepEqual(resolveKey('preview', key('Escape')), { action: 'preview.close', handled: true });
  assert.equal(resolveKey('unknownScope', key('Escape')).handled, false, '默认表未登记的作用域不解析');
  assert.equal(resolveKey('pageInput', key('ArrowUp', { isComposing: true })).handled, false, 'IME 组合期不翻页');
});

test('85 启动载入：有合法记录整体替换 current；无记录/失败保持默认', async (t) => {
  const stored = { ...DEFAULT_BINDINGS, 'pageInput.prev': 'PageUp' };
  stubFetch(t, async () => ({ ok: true, json: async () => ({ value: JSON.stringify(stored) }) }));
  const loaded = await initBindings();
  assert.deepEqual(loaded, { ok: true, source: 'stored' });
  assert.equal(resolveKey('pageInput', key('PageUp')).action, 'pageInput.prev');
  assert.equal(resolveKey('pageInput', key('ArrowUp')).handled, false);

  stubFetch(t, async () => ({ ok: true, json: async () => ({ value: null }) }));
  const none = await initBindings();
  assert.equal(none.source, 'default');
  assert.equal(resolveKey('pageInput', key('ArrowUp')).action, 'pageInput.prev', '无记录回默认');
});

test('85 保存成功同一写点更新 current：新键生效、旧键立即失效；重启后恢复已存绑定', async (t) => {
  // 服务端替身：改动并入已存表，返回整表。
  let written = { ...DEFAULT_BINDINGS };
  const sent = [];
  stubFetch(t, async (url, options) => {
    if (options?.method === 'PATCH') {
      sent.push(JSON.parse(options.body));
      written = { ...written, ...sent.at(-1).changes };
    }
    return { ok: true, json: async () => ({ value: JSON.stringify(written) }) };
  });
  const saved = await saveBindings({ 'pageInput.next': 'PageDown' });
  assert.deepEqual(saved, { ok: true });
  assert.deepEqual(sent, [{ changes: { 'pageInput.next': 'PageDown' } }]);
  assert.equal(resolveKey('pageInput', key('PageDown')).action, 'pageInput.next');
  assert.equal(resolveKey('pageInput', key('ArrowDown')).handled, false, '旧键不再触发');

  // 重启：新会话再次 initBindings 读回同一份持久配置。
  const again = await initBindings();
  assert.equal(again.source, 'stored');
  assert.equal(resolveKey('pageInput', key('PageDown')).action, 'pageInput.next');
});

test('85 冲突/失败不改有效配置：服务端的拒绝原因原样回报，current 逐键不变', async (t) => {
  const before = getBindings();
  for (const conflict of ['duplicate_key', 'invalid_key']) {
    stubFetch(t, async () => ({ ok: false, json: async () => ({ error: 'invalid_pref_value', conflict }) }));
    assert.deepEqual(await saveBindings({ 'pageInput.next': before['pageInput.prev'] }), { ok: false, conflict });
    assert.deepEqual(getBindings(), before, '冲突时 current 逐键不变');
  }

  stubFetch(t, async () => {
    throw new Error('offline');
  });
  assert.deepEqual(await saveBindings({ 'pageInput.next': 'PageDown' }), { ok: false, conflict: 'save_failed' });
  assert.deepEqual(getBindings(), before);
});
