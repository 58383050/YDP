// 465/466（B03 待依赖复核；依赖 B02/B04 已收口）：画师主行 P/Y/D 旁紧凑「其他来源」入口只在
// 真实存在非主来源记录时出现，点击只发 other 事件（由侧栏开就近浮层）；浮层一源一条，
// 同源多独立账号同条目内自动换行（flex-wrap），不拆成两条来源。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Vue from 'vue/dist/vue.common.js';
import { byTestId, loadB03Named, loadB03Sfc, renderB03Sfc, styleRules } from './_sfc.mjs';
import { formatNewSiteBadge } from '../../../src/web/waterfall/new-site-api.js';

const tokens = JSON.parse(fs.readFileSync(new URL('../../../src/web/shell/tokens.json', import.meta.url), 'utf8'));

const stub = { name: 'Stub', props: { accounts: Array, mode: String }, render() {} };
const ERROR_STATES = loadB03Named('artist-panel/RowStatus.vue', 'ERROR_STATES', {}).ERROR_STATES;

function artistRow(entry) {
  const options = loadB03Sfc('artist-panel/ArtistRow.vue', {
    SourceButtons: stub, RowStatus: stub, NameHistory: stub, ERROR_STATES, formatNewSiteBadge,
  });
  const { vm, tree } = renderB03Sfc(options, { entry });
  return { vm, tree };
}

test('465 其他来源不占独立按钮，右键来源管理可查看', () => {
  const entry = {
    type: 'artist', rowKey: 'a1', artistId: 1, name: '画师A', nameRank: 0,
    accounts: [], tasks: [],
    otherSources: [{ platform: 'K', accounts: [{ id: 9, accountUid: 'k-9' }] }],
  };
  const { vm, tree } = artistRow(entry);
  const button = byTestId(tree, 'other-sources-a1');
  assert.equal(button.length, 0);
  const events = [];
  vm.$on('other', (payload) => events.push(payload));
  vm.$emit = vm.$emit.bind(vm);
  // 直接调用模板绑定的处理器语义：$emit('other', { entry, el })。
  const handler = byTestId(tree, 'manage-a1')[0].data.on.contextmenu;
  handler({ preventDefault() {}, stopPropagation() {}, currentTarget: { id: 'anchor' } });
  assert.equal(events.length, 1);
  assert.equal(events[0].entry.artistId, 1);
  assert.deepEqual(events[0].el, { id: 'anchor' });
});

test('465 无其他来源记录时入口本身不存在', () => {
  const { tree } = artistRow({
    type: 'artist', rowKey: 'a2', artistId: 2, name: '画师B', nameRank: 1, accounts: [], tasks: [],
    otherSources: [],
  });
  assert.equal(byTestId(tree, 'other-sources-a2').length, 0);
});

test('466 一源一条：同源多独立账号交同一账号按钮组件渲染（组内自动换行）', () => {
  const SourceButtons = stub;
  const options = loadB03Sfc('artist-panel/OtherSourcesPopover.vue', { tokens, SourceButtons });
  globalThis.window = { innerHeight: 800, innerWidth: 1000 };
  const sources = [
    {
      platform: 'K',
      accounts: [
        { id: 1, accountUid: 'k-1', health: { state: 'active', faults: [] } },
        { id: 2, accountUid: 'k-2', health: { state: 'active', faults: [] } },
      ],
    },
    { platform: 'X', accounts: [{ id: 3, accountUid: 'x-1', health: { state: 'active', faults: [] } }] },
  ];
  const { tree } = renderB03Sfc(options, {
    sources,
    anchor: { top: 100, right: 900, bottom: 120, left: 600 },
  });
  assert.equal(byTestId(tree, 'other-source').length, 2, '两个来源两条，不是三账号三条');
  // 每个来源条目内的账号按钮由主行同一组件渲染：记录原样传入，不在浮层另写一套显示规则。
  const groups = [];
  for (const node of tree.children ?? []) collectButtons(node, groups);
  assert.equal(groups.length, 2, '两个来源各一个账号按钮组');
  assert.deepEqual(groups.map((group) => group.map((account) => account.id)), [[1, 2], [3]]);
  const rules = styleRules('artist-panel/SourceButtons.vue');
  const row = rules.find(([selector]) => selector === '.source-buttons__row');
  assert.match(row[1], /flex-wrap:\s*wrap/, '同源多账号在条目内自然换行');
});

function collectButtons(node, out) {
  if (!node) return;
  if (node.componentOptions?.Ctor?.options?.name === 'Stub') {
    out.push(node.componentOptions.propsData.accounts);
    return;
  }
  for (const child of node.children ?? []) collectButtons(child, out);
}

test('F-11 浮层账号与主行同一语义：停用隐藏、故障账号保留右键人工处理与真实主页', () => {
  const options = loadB03Sfc('artist-panel/SourceButtons.vue', { tokens });
  const accounts = [
    {
      id: 1,
      platform: 'K',
      accountUid: 'k-1',
      displayName: '停用账号',
      homepageUrl: 'https://k.example/u/1',
      health: { state: 'disabled', faults: [] },
    },
    {
      id: 2,
      platform: 'K',
      accountUid: 'k-2',
      displayName: '故障账号',
      homepageUrl: 'https://k.example/u/2',
      health: { state: 'active', faults: [{ issue: 'acct:2:homepage_404', kind: 'homepage_404', detail: '404' }] },
    },
  ];
  const Ctor = Vue.extend(options);
  const vm = new Ctor({ propsData: { accounts, mode: 'row' } });
  vm.$vuetify = { theme: { dark: false } };
  const tree = vm._render();
  const links = byTestId(tree, 'account-button-1').concat(byTestId(tree, 'account-button-2'));
  assert.equal(links.length, 1, '停用账号不出现（G152），故障账号保留');
  assert.equal(links[0].data.attrs['data-testid'], 'account-button-2');
  assert.equal(links[0].data.attrs.href, 'https://k.example/u/2', '已核实主页仍是可点击真实链接');
  assert.equal(typeof links[0].data.on.contextmenu, 'function', '右键人工处理入口保留');
});
