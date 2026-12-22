// seq 1005 / G-CAND-127（F17 UI-04-ROW-STATUS-01）：状态与画师名称同行；异常整行淡红、
// 扫描中柔蓝、普通行沿用原背景；异常优先于扫描中；暗色同语义且文字可读（颜色不再 Grill）。
// 判据对原件：浅色异常 #FCE8E6 / 扫描 #E8F0FE，深色用「降低亮度且保持文字对比」的同语义色；
// 组件只消费 CSS 变量，变量取值唯一出处＝tokens.json。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadB03Sfc, renderB03Sfc, styleRules } from './_sfc.mjs';
import { formatNewSiteBadge } from '../../../src/web/waterfall/new-site-api.js';
import { readWeb } from '../web/_notification-sfc.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const RS = tokens.rowState;

const rowOptions = () =>
  loadB03Sfc('artist-panel/ArtistRow.vue', {
    SourceButtons: { name: 'SourceButtons' },
    RowStatus: { name: 'RowStatus' },
    NameHistory: { name: 'NameHistory' },
    ERROR_STATES: ['failed', 'retry_failed'],
    formatNewSiteBadge,
  });

const entry = (tasks) => ({ type: 'artist', rowKey: 'a1', artistId: 1, name: '画师', selected: false, tasks });

// ---- WCAG 相对亮度/对比度（判据只用 tokens 既有取值，不新造配色）----
const channel = (v) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const parseColor = (value) => {
  const hex = value.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a };
};
const over = (fg, bg) => ({
  r: fg.a * fg.r + (1 - fg.a) * bg.r,
  g: fg.a * fg.g + (1 - fg.a) * bg.g,
  b: fg.a * fg.b + (1 - fg.a) * bg.b,
  a: 1,
});
const luminance = ({ r, g, b }) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const contrast = (fg, bg) => {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
};
// 行文字色继承侧栏 --ap-text（浅色 #000000de / 深色 #FFFFFF），底色是行状态底色。
const textOn = (textColor, background) => contrast(over(parseColor(textColor), parseColor(background)), parseColor(background));

test('1005 异常优先于扫描中：同一行两者并存只染异常淡红，扫描类不被当成异常', () => {
  const { vm } = renderB03Sfc(rowOptions(), {
    entry: entry([
      { id: 1, state: 'scanning' },
      { id: 2, state: 'failed' },
    ]),
  });
  assert.equal(vm.exception, true);
  assert.equal(vm.scanning, false, '异常行不再叠扫描底色');
  const classes = vm._render().data.class;
  assert.equal(classes['artist-row--exception'], true);
  assert.equal(classes['artist-row--scanning'], false);

  const scanningOnly = renderB03Sfc(rowOptions(), { entry: entry([{ id: 3, state: 'scanning' }]) });
  assert.equal(scanningOnly.vm.exception, false);
  assert.equal(scanningOnly.vm.scanning, true);
  assert.equal(scanningOnly.vm._render().data.class['artist-row--scanning'], true);

  const plain = renderB03Sfc(rowOptions(), { entry: entry([]) });
  assert.equal(plain.vm.exception, false);
  assert.equal(plain.vm.scanning, false);
  assert.deepEqual(plain.vm._render().data.class, { 'artist-row--exception': false, 'artist-row--scanning': false, 'artist-row--solo': false });
});

test('1005 普通行不设独立底色：行本体透明，透出侧栏背景', () => {
  const rules = new Map(styleRules('artist-panel/ArtistRow.vue'));
  assert.match(rules.get('.artist-row'), /background:\s*transparent/);
});

test('1005 行状态只消费变量：异常/扫描底色均取自 --ap-* 变量，组件零字面色值', () => {
  const rules = new Map(styleRules('artist-panel/ArtistRow.vue'));
  assert.match(rules.get('.artist-row--exception'), /background:\s*var\(--ap-exception-bg\)/);
  assert.match(rules.get('.artist-row--scanning'), /background:\s*var\(--ap-scanning-bg\)/);
  const css = readWeb('artist-panel/ArtistRow.vue').match(/<style[^>]*>([\s\S]*?)<\/style>/)[1];
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-fA-F]{3,8}\b/);
});

test('1005 侧栏把明暗两套行状态底色下发到同一组变量（主题读取点＝$vuetify.theme.dark）', () => {
  // 只取 ArtistPanel 的 cssVars：组件名按源码 components 列表注入，避免与并发改动耦合。
  const source = readWeb('artist-panel/ArtistPanel.vue');
  const names = (source.match(/components:\s*\{([^}]*)\}/)?.[1] ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
  assert.ok(names.length >= 5, 'ArtistPanel components 列表可读');
  const deps = { tokens };
  for (const name of names) deps[name] = { name };
  const options = loadB03Sfc('artist-panel/ArtistPanel.vue', deps);
  const cssVars = (dark) => options.computed.cssVars.call({ $vuetify: { theme: { dark } } });

  const light = cssVars(false);
  assert.equal(light['--ap-exception-bg'], RS.exceptionBackgroundLight);
  assert.equal(light['--ap-scanning-bg'], RS.scanningBackgroundLight);
  assert.equal(light['--ap-text'], tokens.colors.light.text);

  const dark = cssVars(true);
  assert.equal(dark['--ap-exception-bg'], RS.exceptionBackgroundDark);
  assert.equal(dark['--ap-scanning-bg'], RS.scanningBackgroundDark);
  assert.equal(dark['--ap-text'], tokens.colors.dark.text);
  assert.notEqual(dark['--ap-exception-bg'], light['--ap-exception-bg']);
  assert.notEqual(dark['--ap-scanning-bg'], light['--ap-scanning-bg']);
});

test('1005 暗色与浅色两套底色对行文字均达 WCAG AA（≥4.5:1），异常与扫描可区分', () => {
  const cases = [
    ['浅色异常', tokens.colors.light.text, RS.exceptionBackgroundLight],
    ['浅色扫描', tokens.colors.light.text, RS.scanningBackgroundLight],
    ['暗色异常', tokens.colors.dark.text, RS.exceptionBackgroundDark],
    ['暗色扫描', tokens.colors.dark.text, RS.scanningBackgroundDark],
  ];
  for (const [label, text, background] of cases) {
    const ratio = textOn(text, background);
    assert.ok(ratio >= 4.5, `${label} 对比度 ${ratio.toFixed(2)} 应 ≥ 4.5`);
  }
  // 异常与扫描是两种语义色，不得取同一值（浅色/暗色各自成立）
  assert.notEqual(RS.exceptionBackgroundLight, RS.scanningBackgroundLight);
  assert.notEqual(RS.exceptionBackgroundDark, RS.scanningBackgroundDark);
  // 暗色是降低亮度但保持文字对比的同语义色（亮度低于浅色同语义底色）
  assert.ok(luminance(parseColor(RS.exceptionBackgroundDark)) < luminance(parseColor(RS.exceptionBackgroundLight)));
  assert.ok(luminance(parseColor(RS.scanningBackgroundDark)) < luminance(parseColor(RS.scanningBackgroundLight)));
});
