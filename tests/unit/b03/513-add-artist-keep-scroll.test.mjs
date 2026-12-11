// seq 513 / G-CAND-534：画师成功添加后保持当前列表滚动位置，只有用户主动点击「查看画师」才跳转；
// 定位按稳定画师 ID，不在当前合法结果里时如实提示，不假称已定位、不自动清筛选。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { byTestId, loadSfc, renderSfc, textOf } from '../web/_notification-sfc.js';
import { artistRow, createArtistPanel, flush } from './_artist-panel-harness.mjs';

const List = loadSfc('artist-panel/PanelList.vue', {
  tokens: JSON.parse(fs.readFileSync(new URL('../../../src/web/shell/tokens.json', import.meta.url), 'utf8')),
  getPanelUi: () => ({}),
  setPanelScroll() {},
  resolveKey: () => ({ action: null, handled: false }),
  rangeIds: () => [],
  selectableIds: () => [],
  ArtistRow: { name: 'ArtistRow' },
  EmptyState: { name: 'EmptyState' },
  FastScroll: { name: 'FastScroll' },
  SearchCandidates: { name: 'SearchCandidates' },
});

const ARTISTS = [artistRow(1, 's1'), artistRow(2, 's2')];

test('513 添加回执不遮挡列表并只提供「查看画师」入口', () => {
  const { tree } = renderSfc(List, {
    entries: ARTISTS.map((row) => ({ ...row, type: 'artist', rowKey: `a${row.artistId}` })),
    ui: { panelMode: 'search', panelSort: 'name', viewingArtistId: null, panelPopover: null },
    bindingTargets: ARTISTS,
    added: { artistId: 9, name: '新画师' },
    miss: false,
  });
  assert.equal(textOf(byTestId(tree, 'added-receipt')[0]).replace(/\s+/g, ' ').trim(), '已添加 新画师 查看画师');
  assert.equal(byTestId(tree, 'added-miss').length, 0);
});

test('513 回执点击「查看画师」才发出定位请求', () => {
  const { vm, tree } = renderSfc(List, {
    entries: [],
    ui: { panelMode: 'search', panelSort: 'name', viewingArtistId: null, panelPopover: null },
    bindingTargets: ARTISTS,
    added: { artistId: 9, name: '新画师' },
    miss: true,
  });
  let viewed = 0;
  vm.$on('view-added', () => { viewed += 1; });
  byTestId(tree, 'added-view')[0].data.on.click();
  assert.equal(viewed, 1);
  assert.equal(textOf(byTestId(tree, 'added-miss')[0]), '该画师不在当前筛选结果中');
});

test('513 回执出现本身不滚动列表，用户点击查看才按稳定画师 ID 定位', async () => {
  const { vm, ui, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'search' });
  try {
    vm.added = { artistId: 2, name: '画师2' };
    await flush(vm);
    assert.deepEqual(calls.scrolled, []);
    vm.viewAdded();
    assert.deepEqual(calls.scrolled, [2]);
    assert.equal(vm.addedMiss, false);
    assert.equal(ui.panelMode, 'search');
  } finally {
    dispose();
  }
});

test('513 新画师不在当前筛选结果时如实提示不可定位，不自动清筛选', async () => {
  const { vm, ui, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception' });
  try {
    vm.openSubjects = ['s1'];
    await flush(vm);
    vm.added = { artistId: 2, name: '画师2' };
    await flush(vm);
    vm.scrollToArtist = () => false;
    vm.viewAdded();
    assert.equal(vm.addedMiss, true);
    assert.equal(ui.panelMode, 'exception');
    assert.deepEqual(calls.mode, []);
    assert.deepEqual(calls.viewing, []);
  } finally {
    dispose();
  }
});
