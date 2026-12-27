// seq 470 / G-CAND-470：跨真实画师切换时最多单开——先关旧浮层，再在原位展示新画师自己的来源；
// 任意时刻只有一格打开状态（store 单值），浮层只跟当前可见结果集。
import test from 'node:test';
import assert from 'node:assert/strict';
import { popoverEntry } from '../../../src/web/artist-panel/panel-model.js';
import { artistRow, createArtistPanel, fakeElement } from './_artist-panel-harness.mjs';

const ARTISTS = [
  artistRow(1, 's1', { otherSources: [{ platform: 'p', accountUid: 'a' }] }),
  artistRow(2, 's2', { otherSources: [{ platform: 'y', accountUid: 'b' }] }),
];

test('470 切换画师时单开替换：同一时刻只有一个浮层归属', () => {
  const { vm, ui, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'search' });
  try {
    vm.toggleOther({ entry: { artistId: 1 }, el: fakeElement() });
    assert.equal(ui.panelPopover, 1);
    vm.toggleOther({ entry: { artistId: 2 }, el: fakeElement() });
    assert.equal(ui.panelPopover, 2);
    assert.equal(vm.popoverRow.artistId, 2);
    assert.deepEqual(vm.popoverSources, [{ platform: 'y', accountUid: 'b' }]);
  } finally {
    dispose();
  }
});

test('470 浮层只跟当前可见结果集，不按名称或下标兜底到别的画师', () => {
  const entries = [
    { type: 'artist', artistId: 1, rowKey: 'a1' },
    { type: 'artist', artistId: 2, rowKey: 'a2' },
  ];
  assert.equal(popoverEntry(entries, 2)?.rowKey, 'a2');
  assert.equal(popoverEntry(entries, 9), null);
  assert.equal(popoverEntry(entries, null), null);
});
