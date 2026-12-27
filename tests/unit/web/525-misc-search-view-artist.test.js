// B09 第三段 seq 525（G-CAND-546）：「查看画师」三态落点 + 只读面。
// 状态只来自服务端 viewArtist 判定，前端只决定按钮文案与落点，不二次判身份、不产出禁用态。
import test from 'node:test';
import assert from 'node:assert/strict';
import Vue from 'vue';
import { viewArtistAction } from '../../../src/web/misc-search/view-artist.js';
import { openArtistTarget } from '../../../src/web/misc-search/open-artist.js';
import { onArtistFocus } from '../../../src/web/misc-search/artist-focus.js';
import * as api from '../../../src/web/misc-search/misc-search-api.js';
import { getPanelUi, setPanelOpen, setPanelSearch, setViewingArtist } from '../../../src/web/shell/store.js';

test('525 已登记：按内部稳定画师 ID 定位既有侧栏，不按重名', () => {
  // 服务端 registered 态同时回稳定平台身份（view.js#artistViewOf），检索词只用于定位可见行。
  const action = viewArtistAction({ state: 'registered', artistId: 12, name: '画师甲', platform: 'Y', accountUid: '501' });
  assert.equal(action.label, '查看画师');
  assert.deepEqual(action.target, { kind: 'artist-panel', artistId: 12, term: 'Y:501' });
});

test('525 未登记：可点进入既有画师侧栏检索，预填平台限定的可信来源 UID，并注明仍需人工确认', () => {
  const action = viewArtistAction({ state: 'unregistered', platform: 'Y', accountUid: '777', artist: { id: '777', name: '画师乙' } });
  assert.equal(action.label, '核实并添加画师');
  assert.match(action.hint, /人工确认/);
  assert.deepEqual(action.target, { kind: 'artist-search', term: 'Y:777' });
});

test('525 未登记且无平台身份：只用画师名作检索提示，不伪造 UID', () => {
  const action = viewArtistAction({ state: 'unregistered', platform: null, accountUid: null, artist: { id: 'algo-9', name: '画师丙' } });
  assert.deepEqual(action.target, { kind: 'artist-search', term: '画师丙' });
  assert.equal('artistId' in action.target, false, '入口不得携带任何已建画师身份');
});

test('525 存疑：只给查看证据，不提供任何确认身份的落点', () => {
  const action = viewArtistAction({ state: 'disputed', platform: 'Y', accountUid: '501', candidates: ['a', 'b'] });
  assert.equal(action.label, '查看证据');
  assert.deepEqual(action.target, { kind: 'evidence', candidates: ['a', 'b'] });
  assert.equal('artistId' in action.target, false);
});

test('525 三态语义唯一权威：三态都存在且落点正确，不存在第四态、也不输出禁用字段', () => {
  const states = [
    {
      view: { state: 'registered', artistId: 12, name: '画师甲', platform: 'Y', accountUid: '501' },
      target: { kind: 'artist-panel', artistId: 12, term: 'Y:501' },
    },
    {
      view: { state: 'unregistered', platform: 'Y', accountUid: '777', artist: { id: '777', name: '画师乙' } },
      target: { kind: 'artist-search', term: 'Y:777' },
    },
    { view: { state: 'disputed', platform: 'Y', accountUid: '501', candidates: ['a'] }, target: { kind: 'evidence', candidates: ['a'] } },
  ];
  for (const { view, target } of states) {
    const action = viewArtistAction(view);
    assert.equal(action.state, view.state);
    assert.deepEqual(action.target, target, `${view.state} 的落点`);
    assert.equal('enabled' in action, false, `${view.state} 不得输出禁用字段`);
  }
  assert.equal(viewArtistAction({ state: 'unknown_state' }), undefined, '不存在第四种动作');
  assert.equal(viewArtistAction(), undefined);
});

test('525 打开既有侧栏：写同一份会话态（面板开、检索词、查看画师），不新建画师页', async () => {
  setPanelOpen(false);
  setPanelSearch('previous');
  await openArtistTarget({ kind: 'artist-panel', artistId: 12, term: 'Y:501' });
  const ui = getPanelUi();
  assert.equal(ui.panelOpen, true);
  assert.equal(ui.viewingArtistId, 12);
  assert.equal(ui.panelMode, 'search');
  assert.equal(ui.panelSearch, 'Y:501', '旧检索词必须被本次定位词替换，不得把目标画师筛掉');
});

test('525 点未登记入口：写三处既有会话态并清掉旧查看画师，不新增画师记录', async () => {
  setPanelOpen(false);
  setPanelSearch('');
  setViewingArtist(99);
  const action = viewArtistAction({ state: 'unregistered', platform: 'Y', accountUid: '777', artist: { id: '777', name: '画师乙' } });
  await openArtistTarget(action.target);

  const ui = getPanelUi();
  assert.equal(ui.panelOpen, true);
  assert.equal(ui.panelMode, 'search');
  assert.equal(ui.panelSearch, 'Y:777');
  assert.equal(ui.viewingArtistId, null, '入口只是检索，不得沿用上一位画师');
  // 2026-12-19 用户裁决：检索所得画师需要「导入到画师列表」入口，但只能复用既有身份链，
  // 不得在杂图域新增第二套注册。旧断言要求 api 面恒为 6 项，已按新裁决更正。
  const keys = Object.keys(api).sort();
  for (const required of ['advanceBatch', 'closeBatch', 'createBatch', 'listBatches', 'readBatch', 'thumbUrlOf']) {
    assert.ok(keys.includes(required), `批次端点 ${required} 必须保留`);
  }
  assert.ok(keys.some((key) => /import/i.test(key)), '导入到画师列表入口必须存在');
  assert.equal(keys.some((key) => /register|createArtist/i.test(key)), false, '不得新增第二套注册');
});

test('525 面板已开：定位请求不重挂载，按点击边界直接交付并替换检索词', async () => {
  setPanelOpen(true);
  setPanelSearch('previous');
  const seen = [];
  const off = onArtistFocus((request) => seen.push(request));
  await openArtistTarget({ kind: 'artist-panel', artistId: 9, term: 'Y:9' });
  const ui = getPanelUi();
  assert.equal(ui.panelOpen, true, '已开面板不关闭重开，交付不依赖重挂载');
  assert.equal(ui.panelSearch, 'Y:9');
  await Vue.nextTick();
  assert.deepEqual(seen, [{ artistId: 9, term: 'Y:9' }]);
  assert.equal(ui.viewingArtistId, 9);
  off();
  setPanelOpen(false);
});

test('525 面：批次读/推进端点保留，导入走既有身份链，无改名/移动/删除/建画师入口', () => {
  // thumbUrlOf 是缩略图地址构造（seq 524），不是第五个端点调用，也不写盘。
  // 2026-12-19 用户裁决：新增「导入到画师列表」，复用既有核实/建联/导入流程。
  const keys = Object.keys(api).sort();
  for (const required of ['advanceBatch', 'closeBatch', 'createBatch', 'listBatches', 'readBatch', 'thumbUrlOf']) {
    assert.ok(keys.includes(required), `批次端点 ${required} 必须保留`);
  }
  assert.ok(keys.some((key) => /import/i.test(key)), '导入入口必须存在');
  assert.equal(keys.some((key) => /rename|move|delete|register|createArtist/i.test(key)), false,
    '不得引入改名/移动/删除/建画师入口');
});
