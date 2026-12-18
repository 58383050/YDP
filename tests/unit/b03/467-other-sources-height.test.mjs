// 488/489（B03 待依赖复核；依赖 B02/B04 已收口）：其他来源浮层整体超高时按视口限高并内部纵向滚动；
// 视口下方空间不足时向上浮出、position:fixed 不挤压画布。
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

test('467 浮层超高按视口限高，滚动发生在浮层内部（body overflow-y:auto）', () => {
  const vm = mount({ top: 100, right: 700, bottom: 200, left: 400 }, 600, 800);
  const style = vm.boxStyle;
  assert.ok(style.maxHeight.endsWith('px'));
  const maxHeight = Number.parseFloat(style.maxHeight);
  assert.ok(maxHeight > 0 && maxHeight <= 600 - tokens.otherSources.maxHeightMarginPx * 2);
  const rules = styleRules('artist-panel/OtherSourcesPopover.vue');
  const body = rules.find(([selector]) => selector === '.other-sources__body');
  assert.ok(body, '浮层 body 必须有样式规则');
  assert.match(body[1], /overflow-y:\s*auto/);
});
