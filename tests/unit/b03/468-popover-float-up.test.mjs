// seq 468 / G-CAND-489：其他来源浮层可依视口空间向瀑布流上方浮出而不挤压画布。
// 直接装载 SFC（依赖按名注入，不起浏览器），只断言真实 computed 与样式规则。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadB03Named, loadB03Sfc, renderB03Sfc, styleRules } from './_sfc.mjs';

const tokens = JSON.parse(fs.readFileSync(new URL('../../../src/web/shell/tokens.json', import.meta.url), 'utf8'));

const { sourceLabels } = loadB03Named('artist-panel/SourceButtons.vue', 'sourceLabels', { tokens });

function mount(anchor, innerHeight = 600, innerWidth = 800) {
  const options = loadB03Sfc('artist-panel/OtherSourcesPopover.vue', { tokens, sourceLabels, SourceButtons: { name: 'SourceButtons', render() {} } });
  globalThis.window = { innerHeight, innerWidth };
  const { vm } = renderB03Sfc(options, {
    anchor,
    sources: [{ platform: 'K', accounts: [{ id: 1, accountUid: 'k-1', displayName: '画师K1' }] }],
  });
  return vm;
}

test('468 下方空间不足时向上浮出，position:fixed 不挤压画布', () => {
  const anchor = { top: 500, right: 700, bottom: 590, left: 400 };
  const vm = mount(anchor, 600, 800);
  assert.equal(vm.flipUp, true, '下方仅 2px，应翻到上方');
  assert.equal(vm.boxStyle.top, 'auto');
  assert.equal(vm.boxStyle.bottom, `${600 - anchor.top}px`);
  assert.ok(Number.parseFloat(vm.boxStyle.maxHeight) > 0);
  const rules = styleRules('artist-panel/OtherSourcesPopover.vue');
  const box = rules.find(([selector]) => selector === '.other-sources');
  assert.match(box[1], /position:\s*fixed/);
});
