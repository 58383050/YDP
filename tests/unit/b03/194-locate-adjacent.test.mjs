// seq 194 / G-CAND-202：当前画师最后待办解决后自动定位相邻下一位；处理的是列表末尾时定位相邻前一位，
// 不自动循环回顶部；无剩余画师时交给自动退出（不虚构定位对象）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { artistRow, createArtistPanel, flush, stubOpenItems } from './_artist-panel-harness.mjs';

const ARTISTS = [artistRow(1, 's1'), artistRow(2, 's2'), artistRow(3, 's3')];

test('194 末尾画师解决后定位相邻前一位', async () => {
  const { vm, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception', ui: { viewingArtistId: 3 } });
  const open = stubOpenItems();
  try {
    vm.openSubjects = ['s1', 's2', 's3'];
    await flush(vm);
    open.next([
      { item: { id: 1, subjectKey: 's1' } },
      { item: { id: 2, subjectKey: 's2' } },
    ]);
    await vm.feed.read();
    await flush(vm);
    assert.deepEqual(calls.scrolled, [2]);
  } finally {
    open.restore();
    dispose();
  }
});

test('194 中间画师解决后定位其后相邻画师', async () => {
  const { vm, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception', ui: { viewingArtistId: 2 } });
  const open = stubOpenItems();
  try {
    vm.openSubjects = ['s1', 's2', 's3'];
    await flush(vm);
    open.next([
      { item: { id: 1, subjectKey: 's1' } },
      { item: { id: 3, subjectKey: 's3' } },
    ]);
    await vm.feed.read();
    await flush(vm);
    assert.deepEqual(calls.scrolled, [3]);
  } finally {
    open.restore();
    dispose();
  }
});

test('194 没有剩余画师时不虚构定位对象，交给自动退出', async () => {
  const { vm, ui, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception', ui: { viewingArtistId: 1 } });
  const open = stubOpenItems();
  try {
    vm.openSubjects = ['s1'];
    await flush(vm);
    vm.feed.observe(); // 进入异常筛选：记录眼前真实集合为基线（生产入口 enterException）
    open.next([]);
    await vm.feed.read();
    await flush(vm);
    assert.deepEqual(calls.scrolled, []);
    assert.equal(ui.panelMode, 'search');
  } finally {
    open.restore();
    dispose();
  }
});
