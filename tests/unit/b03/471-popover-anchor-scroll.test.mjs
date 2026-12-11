// seq 471 / G-CAND-471：浮层随画师列表真实滚动保持锚定（按最新真实 rect 重定位），
// 锚定行滚出列表可视区即关闭；不用缓存下标或固定行高推断。
import test from 'node:test';
import assert from 'node:assert/strict';
import { anchorInsideBody } from '../../../src/web/artist-panel/panel-model.js';
import { artistRow, createArtistPanel, fakeElement } from './_artist-panel-harness.mjs';

const ARTISTS = [artistRow(1, 's1'), artistRow(2, 's2')];

test('471 可见性以真实行矩形与列表视口比较', () => {
  const body = { top: 100, bottom: 400 };
  assert.equal(anchorInsideBody({ top: 120, bottom: 160 }, body), true);
  assert.equal(anchorInsideBody({ top: 60, bottom: 100 }, body), true);
  assert.equal(anchorInsideBody({ top: 20, bottom: 80 }, body), false);
  assert.equal(anchorInsideBody({ top: 420, bottom: 460 }, body), false);
});

test('471 滚动后锚定行仍可见时按最新 rect 重定位浮层', () => {
  const { vm, ui, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'search', ui: { panelPopover: 1 } });
  try {
    const rect = { top: 150, right: 40, bottom: 190, left: 10 };
    vm.popoverTrigger = fakeElement(rect);
    vm.$refs.list.scrollerRect = () => ({ top: 100, bottom: 400 });
    vm.reanchor();
    assert.deepEqual(vm.anchor, rect);
    assert.equal(ui.panelPopover, 1);
  } finally {
    dispose();
  }
});

test('471 锚定行滚出可视区或触发入口已脱离文档时关闭浮层', () => {
  const { vm, ui, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'search', ui: { panelPopover: 1 } });
  try {
    vm.popoverTrigger = fakeElement({ top: -80, right: 40, bottom: -40, left: 10 });
    vm.$refs.list.scrollerRect = () => ({ top: 100, bottom: 400 });
    vm.reanchor();
    assert.equal(ui.panelPopover, null);

    vm.toggleOther({ entry: { artistId: 1 }, el: fakeElement() });
    assert.equal(ui.panelPopover, 1);
    vm.popoverTrigger = { isConnected: false, getBoundingClientRect: () => ({}) };
    vm.reanchor();
    assert.equal(ui.panelPopover, null);
  } finally {
    dispose();
  }
});
