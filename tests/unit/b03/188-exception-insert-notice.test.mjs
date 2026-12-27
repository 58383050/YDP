// seq 188 / G-CAND-196：新增人工待办实时插入异常筛选，并按 L02=B「最近新建人工待办优先」调整顺序；
// 不得为了新待办强制滚动列表、切换正在查看的画师或抢焦点。
// 新增人数提示按 D017 归右侧通知栏（普通区），F17 左侧只更新真实列表/筛选/行内状态与可定位结果，
// 不另弹一套新增提醒——本用例同时钉住「左侧无任何新增提示」。
// 读面一律经生产 read()（stubOpenItems 供给响应），不使用测试专用回退入口。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEntries, openTodoSeq } from '../../../src/web/artist-panel/panel-model.js';
import { readWeb } from '../web/_notification-sfc.js';
import { artistRow, createArtistPanel, flush, stubOpenItems } from './_artist-panel-harness.mjs';

const ARTISTS = [artistRow(1, 's1'), artistRow(2, 's2'), artistRow(3, 's3')];

test('188 异常模式按最近新建待办次序倒序，缺失者按名称排名；普通模式不重排', () => {
  const seq = openTodoSeq([
    { item: { id: 5, subjectKey: 's1' } },
    { item: { id: 9, subjectKey: 's2' } },
    { item: { id: 7, subjectKey: 's3' } },
  ]);
  assert.deepEqual(buildEntries(ARTISTS, [], 'exception', 'name', seq).map((entry) => entry.artistId), [2, 3, 1]);
  assert.deepEqual(buildEntries(ARTISTS, [], 'search', 'name', seq).map((entry) => entry.artistId), [1, 2, 3]);
});

test('188 新增待办实时进入集合并按 L02=B 前移，不强制跳转当前画师', async () => {
  const { vm, ui, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception', ui: { viewingArtistId: 1 } });
  const open = stubOpenItems();
  try {
    vm.openSubjects = ['s1'];
    await flush(vm);
    open.next([
      { item: { id: 5, subjectKey: 's1' } },
      { item: { id: 9, subjectKey: 's3' } },
    ]);
    await vm.feed.read();
    await flush(vm);
    assert.deepEqual(vm.entries.map((entry) => entry.artistId), [3, 1]);
    assert.deepEqual(calls.scrolled, []);
    assert.equal(ui.panelMode, 'exception');
    assert.equal(ui.viewingArtistId, 1);
  } finally {
    open.restore();
    dispose();
  }
});

test('188 第一次成功读取不报新增；之后的后台更新只报真正新进入集合的画师', async () => {
  const { vm, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception' });
  const open = stubOpenItems();
  try {
    // 第一次成功读取：建立基线，不把已有异常当作「本次新增」。
    open.next([{ item: { id: 5, subjectKey: 's1' } }]);
    await vm.feed.read();
    await flush(vm);
    assert.deepEqual(calls.newBatch, [], '打开筛选时的基线读取不得报新增');

    // 后台更新：画师 1 仍在集合内（只是新增一条待办），画师 3 真正新进入。
    open.next([
      { item: { id: 5, subjectKey: 's1' } },
      { item: { id: 9, subjectKey: 's3' } },
    ]);
    await vm.feed.read();
    await flush(vm);
    assert.deepEqual(calls.newBatch, [[3]], '只报真正新进入的不同画师');

    // 再次更新：同一画师新增第二条待办，不产生新增画师。
    open.next([
      { item: { id: 5, subjectKey: 's1' } },
      { item: { id: 9, subjectKey: 's3' } },
      { item: { id: 10, subjectKey: 's3' } },
    ]);
    await vm.feed.read();
    await flush(vm);
    assert.equal(calls.newBatch.length, 1, '已在集合内的画师新增待办不计入新增');
  } finally {
    open.restore();
    dispose();
  }
});

test('188 非异常模式不产生新增提示（提示只在异常筛选开启时出现）', async () => {
  const { vm, calls, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'search' });
  const open = stubOpenItems();
  try {
    open.next([{ item: { id: 5, subjectKey: 's1' } }]);
    await vm.feed.read();
    await flush(vm);
    open.next([{ item: { id: 9, subjectKey: 's3' } }]);
    await vm.feed.read();
    await flush(vm);
    assert.deepEqual(calls.newBatch, []);
  } finally {
    open.restore();
    dispose();
  }
});

test('188 F17 左侧不出现任何新增人数提示（D017 归右侧通知栏）', () => {
  for (const file of ['artist-panel/ArtistPanel.vue', 'artist-panel/ExceptionFilterBar.vue', 'artist-panel/PanelList.vue']) {
    const source = readWeb(file);
    assert.doesNotMatch(source, /ExceptionNewNotice/);
    assert.doesNotMatch(source, /新增\s*\d+/);
  }
  const { vm, dispose } = createArtistPanel({ artists: ARTISTS, mode: 'exception' });
  try {
    assert.equal(Object.prototype.hasOwnProperty.call(vm.$data, 'newNotice'), false);
  } finally {
    dispose();
  }
});
