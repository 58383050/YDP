// seq 1007 / G-CAND-129：右缘快速定位滑块的浅色与暗色两套配色，以及悬停变量。
// 判据对原件（M02_画师列表与身份归属.json#G-CAND-129）：
//   浅色背景 #E9EEF6、常态滑块 #D0D9E6、悬停 #A6B7CD；
//   深色背景 #252525、常态 #434B55、悬停 #697583。
// 组件只经 tokens 取值（不写字面色值）；主题读取点唯一＝$vuetify.theme.dark（与 SourceButtons 同范式）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSfc, readWeb, styleRules } from '../web/_notification-sfc.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const options = () => loadSfc('artist-panel/FastScroll.vue', { tokens });
const trackStyleOf = (dark) => options().computed.trackStyle.call({ dark });

test('1007 tokens 持有原件批准的两套滑块配色（深色背景即侧栏 surface）', () => {
  assert.deepEqual(tokens.fastScroll.thumb, {
    light: '#D0D9E6',
    lightHover: '#A6B7CD',
    dark: '#434B55',
    darkHover: '#697583',
  });
  assert.equal(tokens.colors.dark.surface, '#252525');
  assert.equal(tokens.colors.light.surface.toUpperCase(), '#E9EEF6');
});

test('1007 浅色主题：常态/悬停滑块取浅色 token，轨道底色取浅色侧栏 surface', () => {
  const vars = trackStyleOf(false);
  assert.equal(vars['--fs-thumb-bg'], tokens.fastScroll.thumb.light);
  assert.equal(vars['--fs-thumb-hover-bg'], tokens.fastScroll.thumb.lightHover);
  assert.equal(vars['--fs-track-bg'], tokens.colors.light.surface);
  // 几何与动效仍是既有 token（滑块 8px／悬停 12px／命中 14px／150ms）
  assert.equal(vars['--fs-thumb-w'], '8px');
  assert.equal(vars['--fs-thumb-hover-w'], '12px');
  assert.equal(vars.width, '14px');
  assert.equal(vars['--fs-motion'], `${tokens.layout.motionMs}ms`);
});

test('1007 暗色主题：常态/悬停滑块与轨道底色全部切到暗色 token，不残留浅色值', () => {
  const vars = trackStyleOf(true);
  assert.equal(vars['--fs-thumb-bg'], '#434B55');
  assert.equal(vars['--fs-thumb-hover-bg'], '#697583');
  assert.equal(vars['--fs-track-bg'], '#252525');
  assert.notEqual(vars['--fs-thumb-bg'], tokens.fastScroll.thumb.light);
  assert.notEqual(vars['--fs-thumb-hover-bg'], tokens.fastScroll.thumb.lightHover);
});

test('1007 主题读取点＝$vuetify.theme.dark（冷启动与运行时切换同一读取点）', () => {
  assert.equal(options().computed.dark.call({ $vuetify: { theme: { dark: true } } }), true);
  assert.equal(options().computed.dark.call({ $vuetify: { theme: { dark: false } } }), false);
});

test('1007 组件样式只消费变量：滑块底色/轨道底色/悬停色均来自 CSS 变量，无字面色值', () => {
  const rules = new Map(styleRules('artist-panel/FastScroll.vue'));
  assert.match(rules.get('.fast-track'), /background:\s*var\(--fs-track-bg\)/);
  assert.match(rules.get('.fast-track__thumb'), /background:\s*var\(--fs-thumb-bg\)/);
  assert.match(rules.get('.fast-track:hover .fast-track__thumb'), /background:\s*var\(--fs-thumb-hover-bg\)/);
  const css = readWeb('artist-panel/FastScroll.vue').match(/<style[^>]*>([\s\S]*?)<\/style>/)[1];
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-fA-F]{3,8}\b/);
  // 脚本同样不写字面色值：两套配色只在 tokens 里表示一次。
  const script = readWeb('artist-panel/FastScroll.vue').match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.doesNotMatch(script, /#[0-9a-fA-F]{6}\b/);
});
