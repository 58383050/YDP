// seq 469 / G-CAND-469：同一「其他来源」入口再次点击即关闭；浮层及其触发入口之外的合法空白点击才关闭。
// 关闭只改可见性，不改勾选/筛选/当前画师。
import test from 'node:test';
import assert from 'node:assert/strict';
import { popoverAfterToggle, popoverClosesOnDown } from '../../../src/web/artist-panel/panel-model.js';
import { artistRow, createArtistPanel, fakeElement } from './_artist-panel-harness.mjs';

const ARTISTS = [artistRow(1, 's1'), artistRow(2, 's2')];

test('469 同一入口再次点击＝关闭，换入口＝替换', () => {
  assert.equal(popoverAfterToggle(null, 1), 1);
  assert.equal(popoverAfterToggle(1, 1), null);
  assert.equal(popoverAfterToggle(1, 2), 2);
});

test('469 浮层内与触发入口上的点击不是外部空白，只有两者之外的点击才关闭', () => {
  assert.equal(popoverClosesOnDown({ openId: null, insidePopover: false, insideTrigger: false }), false);
  assert.equal(popoverClosesOnDown({ openId: 1, insidePopover: true, insideTrigger: false }), false);
  assert.equal(popoverClosesOnDown({ openId: 1, insidePopover: false, insideTrigger: true }), false);
  assert.equal(popoverClosesOnDown({ openId: 1, insidePopover: false, insideTrigger: false }), true);
});

test('469 组件：再次点击同一入口关闭浮层，不改勾选与当前画师', () => {
  const { vm, ui, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'search' });
  try {
    const el = fakeElement();
    vm.toggleOther({ entry: { artistId: 1 }, el });
    assert.equal(ui.panelPopover, 1);
    vm.toggleOther({ entry: { artistId: 1 }, el });
    assert.equal(ui.panelPopover, null);
    assert.deepEqual(calls.viewing, []);
    assert.equal(ui.viewingArtistId, null);
  } finally {
    dispose();
  }
});

test('469 组件：浮层外点击关闭，浮层内/触发入口上的点击不关闭', () => {
  const { vm, ui, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'search', ui: { panelPopover: 1 } });
  try {
    const el = fakeElement();
    vm.popoverTrigger = { ...el, contains: (target) => target === 'trigger' };
    vm.$el = { querySelector: () => ({ contains: (target) => target === 'inside' }) };
    vm.onDocumentDown({ target: 'inside' });
    assert.equal(ui.panelPopover, 1);
    vm.onDocumentDown({ target: 'trigger' });
    assert.equal(ui.panelPopover, 1);
    vm.onDocumentDown({ target: 'blank' });
    assert.equal(ui.panelPopover, null);
  } finally {
    dispose();
  }
});
