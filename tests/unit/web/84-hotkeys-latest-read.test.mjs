// seq 84（F03）：生效键位只由最后一次读取或其后的保存改写，迟到的旧读取丢弃。
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_BINDINGS, getBindings, loadBindings, saveBindings } from '../../../src/web/shell/hotkeys.js';

const table = (key) => ({ ...DEFAULT_BINDINGS, 'preview.next': key });
const ok = (key) => ({ ok: true, json: async () => ({ value: JSON.stringify(table(key)) }) });

function heldFetch(t) {
  const realFetch = globalThis.fetch;
  const pending = [];
  globalThis.fetch = (url, options) => new Promise((resolve) => pending.push({ options, resolve }));
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  return pending;
}

test('84 后发读取先到后，先发读取迟到不回写', async (t) => {
  const pending = heldFetch(t);
  const first = loadBindings();
  const second = loadBindings();
  pending[1].resolve(ok('M'));
  assert.equal((await second).ok, true);
  pending[0].resolve(ok('N'));
  assert.equal((await first).ok, false);
  assert.equal(getBindings()['preview.next'], 'M');
});

test('84 保存成功后，保存前发出的读取迟到不回写', async (t) => {
  const pending = heldFetch(t);
  const read = loadBindings();
  const saved = saveBindings({ 'preview.next': 'K' });
  pending[1].resolve(ok('K'));
  assert.deepEqual(await saved, { ok: true });
  pending[0].resolve(ok('N'));
  assert.equal((await read).ok, false);
  assert.equal(getBindings()['preview.next'], 'K');
});
