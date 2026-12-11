// seq 193 / G-CAND-201：异常筛选内既有画师新增待办只更新该画师状态、行内提醒与 L02=B 排序，
// 不出现新增人数提示，也不出现「新增 0 位」替代弹窗。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEntries, openTodoSeq } from '../../../src/web/artist-panel/panel-model.js';
import { readWeb } from '../web/_notification-sfc.js';
import { artistRow, createArtistPanel, flush, stubOpenItems } from './_artist-panel-harness.mjs';

const ARTISTS = [artistRow(1, 's1'), artistRow(2, 's2')];

test('193 既有画师新增待办不产生新增画师数，但排序前移到最近新建待办', () => {
  const seq = openTodoSeq([
    { item: { id: 5, subjectKey: 's1' } },
    { item: { id: 12, subjectKey: 's1' } },
    { item: { id: 9, subjectKey: 's2' } },
  ]);
  assert.deepEqual(buildEntries(ARTISTS, [], 'exception', 'name', seq).map((entry) => entry.artistId), [1, 2]);
});

test('193 只有既有画师新增时左侧只更新排序与状态，无任何新增提示', async () => {
  const { vm, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception' });
  const open = stubOpenItems();
  try {
    vm.openSubjects = ['s1', 's2'];
    await flush(vm);
    open.next([
      { item: { id: 5, subjectKey: 's1' } },
      { item: { id: 12, subjectKey: 's1' } },
      { item: { id: 9, subjectKey: 's2' } },
    ]);
    await vm.feed.read();
    await flush(vm);
    assert.deepEqual(vm.entries.map((entry) => entry.artistId), [1, 2]);
    assert.deepEqual(calls.notice, []);
    assert.doesNotMatch(readWeb('artist-panel/ArtistPanel.vue'), /新增\s*\d+/);
  } finally {
    open.restore();
    dispose();
  }
});
