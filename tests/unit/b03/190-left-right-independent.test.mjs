// seq 190 / G-CAND-198：左右两侧下一待办各自独立前进，不强行统一当前画师；
// 左侧定位只滚动画师列表，不改当前查看画师、不改勾选、不打开 F13。
import test from 'node:test';
import assert from 'node:assert/strict';
import { artistRow, createArtistPanel, flush, stubOpenItems } from './_artist-panel-harness.mjs';

const ARTISTS = [artistRow(1, 's1'), artistRow(2, 's2'), artistRow(3, 's3'), artistRow(4, 's4')];

test('190 等长成员替换时左侧按自身显示序前进，不跟随右侧当前画师', async () => {
  const { vm, ui, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception', ui: { viewingArtistId: 2 } });
  const open = stubOpenItems();
  try {
    vm.openSubjects = ['s1', 's2', 's3'];
    await flush(vm);
    assert.deepEqual(vm.entries.map((entry) => entry.artistId), [1, 2, 3]);
    open.next([
      { item: { id: 1, subjectKey: 's1' } },
      { item: { id: 3, subjectKey: 's3' } },
      { item: { id: 4, subjectKey: 's4' } },
    ]);
    await vm.feed.read();
    await flush(vm);
    assert.deepEqual(calls.scrolled, [3]);
    assert.deepEqual(calls.viewing, []);
    assert.equal(ui.viewingArtistId, 2);
  } finally {
    open.restore();
    dispose();
  }
});

test('190 当前查看画师在首位时离开，定位其后第一位；不循环', async () => {
  const { vm, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception', ui: { viewingArtistId: 1 } });
  const open = stubOpenItems();
  try {
    vm.openSubjects = ['s1', 's2', 's3'];
    await flush(vm);
    open.next([
      { item: { id: 2, subjectKey: 's2' } },
      { item: { id: 3, subjectKey: 's3' } },
    ]);
    await vm.feed.read();
    await flush(vm);
    assert.deepEqual(calls.scrolled, [2]);
  } finally {
    open.restore();
    dispose();
  }
});

test('190 左侧定位不改变筛选模式与浮层，也不触发处置动作', async () => {
  const { vm, ui, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception', ui: { viewingArtistId: 1 } });
  const open = stubOpenItems();
  try {
    vm.openSubjects = ['s1', 's2'];
    await flush(vm);
    open.next([{ item: { id: 2, subjectKey: 's2' } }]);
    await vm.feed.read();
    await flush(vm);
    assert.equal(ui.panelMode, 'exception');
    assert.equal(ui.panelPopover, null);
    assert.deepEqual(calls.mode, []);
    assert.deepEqual(calls.notice, []);
  } finally {
    open.restore();
    dispose();
  }
});
