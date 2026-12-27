// seq 192 / G-CAND-200：最后一位待办画师处理完后自动回普通列表；
// 读取失败与迟到响应不得触发虚假清零（不把失败当空集合）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { artistRow, createArtistPanel, flush } from './_artist-panel-harness.mjs';

const ARTISTS = [artistRow(1, 's1'), artistRow(2, 's2')];

function stubFetch(handler) {
  const original = globalThis.fetch;
  globalThis.fetch = handler;
  return () => { globalThis.fetch = original; };
}

test('192 成功读取到空集合且旧集合非空时自动退出筛选并回到普通列表', async () => {
  const { vm, ui, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception' });
  const restore = stubFetch(async () => ({ ok: true, json: async () => ({ items: [] }) }));
  try {
    vm.openSubjects = ['s1'];
    vm.feed.observe(); // 进入异常筛选：记录眼前真实集合为基线（生产入口 enterException）
    await vm.fetchOpenItems();
    assert.equal(ui.panelMode, 'search');
    assert.deepEqual(vm.openSubjects, []);
    assert.equal(vm.openItemsError, false);
  } finally {
    restore();
    dispose();
  }
});

test('192 读取失败时保持上次真实集合，不退出、不伪造空结果', async () => {
  const { vm, ui, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception' });
  const restore = stubFetch(async () => ({ ok: false, json: async () => ({}) }));
  try {
    vm.openSubjects = ['s1'];
    await vm.fetchOpenItems();
    assert.deepEqual(vm.openSubjects, ['s1']);
    assert.equal(vm.openItemsError, true);
    assert.equal(ui.panelMode, 'exception');
    assert.equal(vm.exceptionIds.has(1), true);
  } finally {
    restore();
    dispose();
  }
});

test('192 迟到响应（序号落后）被丢弃，不参与清零', async () => {
  const { vm, ui, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception' });
  const pending = [];
  const restore = stubFetch(() => new Promise((resolve) => pending.push(resolve)));
  try {
    vm.openSubjects = ['s1'];
    const first = vm.fetchOpenItems();
    const second = vm.fetchOpenItems();
    pending[1]({ ok: true, json: async () => ({ items: [{ item: { id: 2, subjectKey: 's1' } }] }) });
    await second;
    assert.deepEqual(vm.openSubjects, ['s1']);
    pending[0]({ ok: true, json: async () => ({ items: [] }) });
    await first;
    assert.deepEqual(vm.openSubjects, ['s1']);
    assert.equal(ui.panelMode, 'exception');
  } finally {
    restore();
    dispose();
  }
});

test('192 响应体形状不合法按读取失败处理，不用空集覆盖', async () => {
  const { vm, ui, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception' });
  const restore = stubFetch(async () => ({ ok: true, json: async () => ({ nope: 1 }) }));
  try {
    vm.openSubjects = ['s1'];
    await vm.fetchOpenItems();
    assert.deepEqual(vm.openSubjects, ['s1']);
    assert.equal(vm.openItemsError, true);
    assert.equal(ui.panelMode, 'exception');
    await flush(vm);
  } finally {
    restore();
    dispose();
  }
});
