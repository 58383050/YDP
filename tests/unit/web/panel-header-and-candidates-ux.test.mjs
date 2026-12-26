// 画师侧栏顶部与单候选导入交互的行为契约测试：
// 1. 顶部栏不再暴露「导入本地目录」冗余入口；
// 2. 搜索框占位提示与悬停说明覆盖实际支持的检索与链接识别范围；
// 3. 单候选识别结果默认即可一键「新建画师」（无需先选“请选择”），切到已有画师时转为「关联至画师」；
// 4. 候选区遵循 tokens.json 暗色/亮色主题参数，不写死浅色背景。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSfc, renderSfc, byTestId, textOf } from './_notification-sfc.js';
import { bindingFailureMessage } from '../../../src/web/artist-panel/binding-error.js';
import { artistProfiles } from '../../../src/web/waterfall/external-links.js';

const tokens = JSON.parse(readFileSync(new URL('../../../src/web/shell/tokens.json', import.meta.url), 'utf8'));

const SINGLE_CANDIDATE = [
  {
    platform: 'P',
    accountUid: '75102328',
    displayName: '真理特利迦',
    homepageUrl: 'https://www.pixiv.net/users/75102328',
    strength: 'strong',
    evidence: [{ kind: 'cross_link', url: 'https://www.pixiv.net/artworks/126919363' }],
  },
];

test('ArtistPanel 不再包含导入本地目录入口', () => {
  const source = readFileSync(new URL('../../../src/web/artist-panel/ArtistPanel.vue', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /LocalLibraryImport|导入本地目录/);
});

test('PanelHeader 搜索框文案覆盖名称/UID/作品号/链接并提供悬停提示', (t) => {
  const options = loadSfc('artist-panel/PanelHeader.vue', {});
  const { vm, tree } = renderSfc(options, { term: '', sort: 'name', mode: 'search' });
  t.after(() => vm.$destroy());
  const inputs = byTestId(tree, 'panel-search');
  assert.equal(inputs.length, 1);
  const attrs = inputs[0].data?.attrs ?? {};
  assert.equal(attrs.placeholder, '画师名 / UID / 作品号 / 链接');
  assert.match(String(attrs.title ?? ''), /拼音/);
  assert.match(String(attrs.title ?? ''), /uid|pid|yid|did/i);
});

test('SearchCandidates 单候选默认选中新建画师且按钮直接可用，切换已有画师后转为关联至画师', async (t) => {
  const options = loadSfc('artist-panel/SearchCandidates.vue', { tokens, bindingFailureMessage, SourceButtons: { name: 'SourceButtons', render: (h) => h('div') } });
  const { vm, tree } = renderSfc(options, {
    result: { outcome: 'ok', candidates: SINGLE_CANDIDATE },
    targets: [{ artistId: 7, name: '已有画师' }],
  });
  t.after(() => vm.$destroy());

  assert.equal(vm.targetId, 'new');
  const [btn] = byTestId(tree, 'candidate-associate');
  assert.ok(btn, '单候选应显示主操作按钮');
  assert.notEqual(btn.data?.attrs?.disabled, true);
  assert.equal(textOf(btn).trim(), '新建画师');

  // 切换到已有画师时，按钮文案变为「关联至画师」
  vm.targetId = 7;
  await vm.$nextTick();
  const [btnAfter] = byTestId(vm._render(), 'candidate-associate');
  assert.equal(textOf(btnAfter).trim(), '关联至画师');
});

test('SearchCandidates 暗色主题使用 tokens.colors.dark 而非写死浅色', (t) => {
  const options = loadSfc('artist-panel/SearchCandidates.vue', { tokens, bindingFailureMessage, SourceButtons: { name: 'SourceButtons', render: (h) => h('div') } });
  options.beforeCreate = function () {
    this.$vuetify = { theme: { dark: true } };
  };
  const { vm } = renderSfc(options, {
    result: { outcome: 'ok', candidates: SINGLE_CANDIDATE },
    targets: [],
  });
  t.after(() => vm.$destroy());
  assert.equal(vm.cssVars['--sc-bg'], tokens.colors.dark.background);
  assert.equal(vm.cssVars['--sc-border'], tokens.colors.dark.border);
  assert.equal(vm.cssVars['--sc-new-accent'], tokens.rowState.newArtistAccentDark);
});

test('SearchCandidates 按画师行样式展示新画师徽章与跨站图标，不再展示死文本链接', (t) => {
  const SourceButtons = { name: 'SourceButtons', props: ['mode', 'accounts'], render: (h) => h('div') };
  const options = loadSfc('artist-panel/SearchCandidates.vue', { tokens, bindingFailureMessage, SourceButtons });
  const enriched = [{
    ...SINGLE_CANDIDATE[0],
    accounts: [
      { id: 'P:75102328', platform: 'P', accountUid: '75102328', displayName: '真理特利迦', homepageUrl: 'https://www.pixiv.net/users/75102328', rank: 0, health: { state: 'normal', faults: [] } },
      { id: 'D:3001', platform: 'D', accountUid: '3001', displayName: 'trigger_artist', homepageUrl: 'https://danbooru.donmai.us/posts?tags=trigger_artist', rank: 1, health: { state: 'normal', faults: [] } },
    ],
  }];
  const { vm, tree } = renderSfc(options, {
    result: { outcome: 'ok', candidates: enriched },
    targets: [{ artistId: 7, name: '已有画师' }],
  });
  t.after(() => vm.$destroy());

  const [badge] = byTestId(tree, 'candidate-new-badge');
  assert.ok(badge, '新画师候选应在名称前显示「新」徽章');
  assert.equal(textOf(badge).trim(), '新');
  assert.equal(byTestId(tree, 'candidate-home').length, 0, '不应再输出纯文本死链接');

  const sourceNodes = [];
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.componentOptions?.tag === 'SourceButtons') sourceNodes.push(node.componentOptions.propsData);
    for (const child of node.children ?? []) walk(child);
  };
  walk(tree);
  assert.equal(sourceNodes.length, 1);
  assert.equal(sourceNodes[0].mode, 'row');
  assert.deepEqual(sourceNodes[0].accounts.map((a) => a.platform), ['P', 'D']);
});

test('SourceButtons 与瀑布流画师链接将 Pixiv 用户主页转为 /artworks 作品页', (t) => {
  const options = loadSfc('artist-panel/SourceButtons.vue', { tokens });
  options.beforeCreate = function () { this.$vuetify = { theme: { dark: false } }; };
  options.beforeDestroy = undefined;
  const accounts = [
    { id: 1, platform: 'P', accountUid: '16798951', displayName: '画师甲', homepageUrl: 'https://www.pixiv.net/users/16798951', rank: 0, health: { state: 'normal', faults: [] } },
    { id: 2, platform: 'P', accountUid: '16798952', displayName: '画师乙', homepageUrl: 'https://www.pixiv.net/en/users/16798952/', rank: 1, health: { state: 'normal', faults: [] } },
    { id: 3, platform: 'D', accountUid: '3001', displayName: 'dan_artist', homepageUrl: 'https://danbooru.donmai.us/posts?tags=dan_artist', rank: 2, health: { state: 'normal', faults: [] } },
  ];
  const { vm, tree } = renderSfc(options, { accounts, mode: 'row' });
  t.after(() => vm.$destroy());
  assert.equal(byTestId(tree, 'account-button-1')[0].data?.attrs?.href, 'https://www.pixiv.net/users/16798951/artworks');
  assert.equal(byTestId(tree, 'account-button-2')[0].data?.attrs?.href, 'https://www.pixiv.net/en/users/16798952/artworks');
  assert.equal(byTestId(tree, 'account-button-3')[0].data?.attrs?.href, 'https://danbooru.donmai.us/posts?tags=dan_artist');

  const profiles = artistProfiles(accounts, 'P');
  assert.equal(profiles[0].href, 'https://www.pixiv.net/users/16798951/artworks');
  assert.equal(profiles[1].href, 'https://www.pixiv.net/users/16798952/artworks');
});
