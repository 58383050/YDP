// seq 500 / G-CAND-500：其他来源账号数据变更时原位安全刷新；仍有真实来源则保持打开，
// 最后一个合法来源消失则立即关闭，不保留空白浮层。
import test from 'node:test';
import assert from 'node:assert/strict';
import { popoverAfterRefresh } from '../../../src/web/artist-panel/panel-model.js';
import { artistRow, createArtistPanel, fakeElement, flush } from './_artist-panel-harness.mjs';

test('500 仍有至少一个真实来源时保持打开，最后一个消失时关闭', () => {
  assert.equal(popoverAfterRefresh([{ platform: 'p', accountUid: 'a' }]), true);
  assert.equal(popoverAfterRefresh([]), false);
  assert.equal(popoverAfterRefresh(undefined), false);
});

test('500 来源数据刷新后浮层原位跟随该画师', async () => {
  const artists = [artistRow(1, 's1', { otherSources: [{ platform: 'p', accountUid: 'a' }] })];
  const { vm, ui, dispose } = createArtistPanel({ artists, mode: 'search', ui: { panelPopover: 1 } });
  try {
    vm.popoverTrigger = fakeElement();
    vm.$refs.list.scrollerRect = () => ({ top: 0, bottom: 400 });
    vm.panel.artists[0].otherSources.push({ platform: 'y', accountUid: 'b' });
    await flush(vm);
    assert.equal(ui.panelPopover, 1);
    assert.equal(vm.popoverSources.length, 2);
  } finally {
    dispose();
  }
});

test('500 最后一个真实来源消失时立即关闭浮层', async () => {
  const artists = [artistRow(1, 's1', { otherSources: [{ platform: 'p', accountUid: 'a' }] })];
  const { vm, ui, dispose } = createArtistPanel({ artists, mode: 'search', ui: { panelPopover: 1 } });
  try {
    vm.popoverTrigger = fakeElement();
    vm.$refs.list.scrollerRect = () => ({ top: 0, bottom: 400 });
    vm.panel.artists[0].otherSources = [];
    await flush(vm);
    assert.equal(ui.panelPopover, null);
    assert.equal(vm.popoverTrigger, null);
  } finally {
    dispose();
  }
});
