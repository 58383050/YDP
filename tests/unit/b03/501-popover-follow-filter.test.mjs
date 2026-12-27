// seq 501 / G-CAND-522：搜索/排序/异常筛选等真实数据条件变化时，原入口仍合法可见则浮层跟随重定位，
// 原画师离开结果集则关闭；不按名称、下标或相邻行改投另一位画师。
import test from 'node:test';
import assert from 'node:assert/strict';
import { artistRow, createArtistPanel, fakeElement, flush } from './_artist-panel-harness.mjs';

const ARTISTS = [
  artistRow(1, 's1', { otherSources: [{ platform: 'p', accountUid: 'a' }] }),
  artistRow(2, 's2', { otherSources: [{ platform: 'y', accountUid: 'b' }] }),
];

test('501 原画师被筛选排除时浮层自动关闭', async () => {
  const { vm, ui, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception', ui: { panelPopover: 2 } });
  try {
    vm.popoverTrigger = fakeElement();
    vm.$refs.list.scrollerRect = () => ({ top: 0, bottom: 400 });
    vm.openSubjects = ['s1', 's2'];
    await flush(vm);
    assert.equal(vm.popoverRow.artistId, 2);
    vm.openSubjects = ['s1'];
    await flush(vm);
    assert.equal(ui.panelPopover, null);
  } finally {
    dispose();
  }
});

test('501 排序变化后原画师仍可见时浮层保持打开并跟随重定位', async () => {
  const { vm, ui, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'search', ui: { panelPopover: 2 } });
  try {
    const rect = { top: 200, right: 40, bottom: 240, left: 10 };
    vm.popoverTrigger = fakeElement(rect);
    vm.$refs.list.scrollerRect = () => ({ top: 0, bottom: 400 });
    vm.ui.panelSort = 'date';
    await flush(vm);
    assert.equal(ui.panelPopover, 2);
    assert.deepEqual(vm.anchor, rect);
  } finally {
    dispose();
  }
});
