// seq 835 / 补充裁决 1-4：合作作品链接展示与勾选批量导入。
// 裁定：展示「第一作者最高、社团第二、其他按署名顺序」；每项有勾选框、支持单选/多选/Ctrl+A；
// 点击批量导入按既有完整导入流程处理已勾选项；部分失败保留已成功项并可独立重试；
// 同站限制与通知；待确认界面展示真实证据。
// 现状核对：SearchCandidates.vue 只有逐项「确认绑定」按钮，无勾选框、无多选、无 Ctrl+A、
// 无批量导入、无同站限制、无逐项重试；且直接按 result.candidates 顺序渲染，不排序。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSfc, renderSfc, byTestId, textOf } from './_notification-sfc.js';

const tokens = JSON.parse(readFileSync(new URL('../../../src/web/shell/tokens.json', import.meta.url), 'utf8'));

const COOP = [
  { displayName: 'second', platform: 'Y', accountUid: '502', strength: 'weak', queued: true, candidateId: 2, rank: 2, evidence: [{ kind: 'catalog_tag', url: 'https://yande.re/post/show/777' }] },
  { displayName: 'circle', platform: 'Y', accountUid: 'circle', strength: 'weak', queued: true, candidateId: 1, rank: 1, evidence: [{ kind: 'circle_tag', url: 'https://yande.re/post/show/777' }] },
  { displayName: 'first', platform: 'Y', accountUid: '501', strength: 'weak', queued: true, candidateId: 3, rank: 0, evidence: [{ kind: 'catalog_tag', url: 'https://yande.re/post/show/777' }] },
];

function render(t, candidates = COOP) {
  const options = loadSfc('artist-panel/SearchCandidates.vue', { tokens });
  const { vm, tree } = renderSfc(options, { result: { outcome: 'ok', candidates }, targets: [] });
  t.after(() => vm.$destroy());
  return { vm, tree };
}

test('835 合作候选展示顺序为第一作者最高、社团第二、其余按署名顺序', (t) => {
  // 服务端传入顺序打乱（second/circle/first），界面须重新排序。
  const { tree } = render(t);
  const names = byTestId(tree, 'candidate-name').map((node) => node.children?.[0]?.text ?? node.text ?? '');
  assert.deepEqual(names, ['first', 'circle', 'second'], '候选须按合作署名顺序重排展示');
});

test('835 全体候选缺少 rank 时保持服务端原顺序', (t) => {
  const unranked = [
    { displayName: 'beta', platform: 'Y', accountUid: '602', queued: true, candidateId: 21, evidence: [] },
    { displayName: 'alpha', platform: 'Y', accountUid: '601', queued: true, candidateId: 22, evidence: [] },
  ];
  const { tree } = render(t, unranked);
  const names = byTestId(tree, 'candidate-name').map((node) => node.children?.[0]?.text ?? node.text ?? '');
  assert.deepEqual(names, ['beta', 'alpha'], '缺顺位时不得按名称或 UID 推断首署');
});
test('835 每项提供勾选框，支持多选与 Ctrl+A 全选', (t) => {
  const { tree } = render(t);
  assert.equal(byTestId(tree, 'candidate-checkbox').length, COOP.length, '每项须有勾选框');
  const selectAll = byTestId(tree, 'candidate-select-all');
  assert.ok(selectAll.length >= 1, '须提供全选（Ctrl+A）控件');
});

test('835 点击批量导入按既有完整导入流程处理已勾选项', (t) => {
  const { vm, tree } = render(t);
  const button = byTestId(tree, 'candidate-batch-import');
  assert.ok(button.length === 1, '须提供批量导入入口');
  assert.equal(typeof vm.batchImport, 'function', '批量导入须有实现（组合根或方法）');
});

test('835 部分失败保留已成功项并可独立重试', (t) => {
  const { tree } = render(t);
  assert.ok(byTestId(tree, 'candidate-retry').length > 0, '失败项须提供独立重试入口');
});

test('835 同站限制在批量导入前给出提示', (t) => {
  const { vm } = render(t);
  assert.equal(typeof vm.batchSiteLimit, 'function', '同站限制须在导入前校验');
});

test('835 待确认界面展示真实证据而非空占位', async (t) => {
  const { vm } = render(t);
  // 逐项展开依据后，界面须展示真实证据项与链接，不得只留空占位。
  vm.result.candidates.forEach((_, index) => vm.toggle(index));
  await vm.$nextTick();
  const { tree } = { tree: vm._render() };
  assert.ok(byTestId(tree, 'candidate-evidence').length > 0, '展开依据须存在');
  const shown = textOf(tree);
  assert.match(shown, /catalog_tag/, '须展示真实证据项');
  assert.match(shown, /yande\.re\/post\/show\/777/, '须展示真实证据链接');
});
