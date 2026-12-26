// seq 507 / G-CAND-528（F17-LIST-02 第1题）：长名称单行省略，完整真实名字按需可查看。
// 判据对原件：「鼠标悬停、键盘聚焦及等效可访问方式须能读取原始完整真实名称；触摸等无悬停环境
// 应提供合法的查看全文方式」。title/aria-label 已可读；本用例补无悬停路径（键盘聚焦 / 触摸长按）
// 的行内完整名气泡，并锁定「点击名称仍只 solo、不改勾选、不打开其他面」。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadB03Sfc, renderB03Sfc, byTestId, textOf, styleRules } from './_sfc.mjs';
import { formatNewSiteBadge } from '../../../src/web/waterfall/new-site-api.js';

const LONG = '库'.repeat(60); // 真实超宽名称（与 e2e 长名用例同一取值）

const options = () =>
  loadB03Sfc('artist-panel/ArtistRow.vue', {
    SourceButtons: { name: 'SourceButtons' },
    RowStatus: { name: 'RowStatus' },
    NameHistory: { name: 'NameHistory' },
    ERROR_STATES: ['failed', 'retry_failed'],
    formatNewSiteBadge,
  });

const entry = (extra = {}) => ({
  type: 'artist',
  rowKey: 'a1',
  artistId: 1,
  name: LONG,
  selected: false,
  tasks: [],
  ...extra,
});

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('507 名称元素可聚焦（tabindex="0"），aria-label 保留完整名且无延迟的原生提示已移除', () => {
  const { tree } = renderB03Sfc(options(), { entry: entry() });
  const [name] = byTestId(tree, 'artist-name-a1');
  assert.equal(name.data.attrs.tabindex, '0');
  assert.equal(name.data.attrs['aria-label'], LONG);
  assert.equal(name.data.attrs.title, undefined);
});

test('507 无悬停路径：键盘聚焦行内显示完整名气泡，失焦即隐藏', () => {
  const { vm } = renderB03Sfc(options(), { entry: entry() });
  assert.equal(byTestId(vm._render(), 'artist-name-full').length, 0, '默认不显示气泡');

  vm.nameFocus = true;
  const focused = byTestId(vm._render(), 'artist-name-full');
  assert.equal(focused.length, 1);
  assert.equal(textOf(focused[0]), LONG);

  vm.nameFocus = false;
  assert.equal(byTestId(vm._render(), 'artist-name-full').length, 0, '失焦隐藏');
});

test('507 触摸长按（≥500ms）显示完整名，抬手/取消隐藏；不足时长不显示', async () => {
  const { vm } = renderB03Sfc(options(), { entry: entry() });
  vm.startLongPress();
  assert.equal(vm.showFullName, false, '按下瞬间不显示');
  await delay(120);
  vm.endLongPress();
  assert.equal(vm.showFullName, false, '短按（<500ms）不显示');

  vm.startLongPress();
  await delay(560);
  assert.equal(vm.showFullName, true);
  assert.equal(byTestId(vm._render(), 'artist-name-full').length, 1);
  vm.endLongPress();
  assert.equal(vm.showFullName, false, '触摸结束即隐藏');
  assert.equal(byTestId(vm._render(), 'artist-name-full').length, 0);
});

test('507 点击名称仍只触发 solo：不发 select、不改勾选、不打开其他面', () => {
  const { vm } = renderB03Sfc(options(), { entry: entry() });
  const emitted = [];
  vm.$on('solo', (payload) => emitted.push(['solo', payload]));
  vm.$on('select', (payload) => emitted.push(['select', payload]));
  vm.$on('manage', (payload) => emitted.push(['manage', payload]));
  vm.$on('other', (payload) => emitted.push(['other', payload]));
  const [name] = byTestId(vm._render(), 'artist-name-a1');
  name.data.on.click({ type: 'click' });
  assert.deepEqual(emitted, [['solo', { artistId: 1 }]]);
});

test('507 单行省略仍是样式事实：名称区域 nowrap + 尾部省略，不换行不压掉状态/来源', () => {
  const rules = new Map(styleRules('artist-panel/ArtistRow.vue'));
  const name = rules.get('.artist-row__name');
  assert.match(name, /white-space:\s*nowrap/);
  assert.match(name, /text-overflow:\s*ellipsis/);
  assert.match(name, /overflow:\s*hidden/);
});

test('26 悬停当帧可见别名，移开即隐藏，主行无抓取日期和别名按钮', () => {
  const { vm, tree } = renderB03Sfc(options(), { entry: entry({ formerNames: ['旧名'], platformNames: ['别称'] }) });
  const [name] = byTestId(tree, 'artist-name-a1');
  name.data.on.mouseenter();
  const fullName = textOf(byTestId(vm._render(), 'artist-name-full')[0]);
  assert.match(fullName, /各站点用户名：别称/);
  assert.match(fullName, /其他名称：旧名/);
  name.data.on.mouseleave();
  assert.equal(byTestId(vm._render(), 'artist-name-full').length, 0);
  for (const id of ['fetch-date-a1', 'name-history-a1']) assert.equal(byTestId(tree, id).length, 0);
});
